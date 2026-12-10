import type { ImageAttachment } from "../types";

const week = 7 * 24 * 60 * 60 * 1000;
const maxBytes = 8 * 1024 * 1024;
type StoredImage = { id: string; blob: Blob; used: number };
let database: Promise<IDBDatabase> | undefined;

function openImages() {
  if (!database) {
    database = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("agentation-images", 1);
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore("images", { keyPath: "id" });
        store.createIndex("used", "used");
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); database = undefined; };
        const store = db.transaction("images", "readwrite").objectStore("images");
        const expired = store.index("used").openCursor(IDBKeyRange.upperBound(Date.now() - week));
        expired.onsuccess = () => { const cursor = expired.result; if (cursor) { cursor.delete(); cursor.continue(); } };
        resolve(db);
      };
    }).catch(error => { database = undefined; throw error; });
  }
  return database;
}

async function persist(id: string, blob: Blob) {
  const db = await openImages();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction("images", "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    tx.objectStore("images").put({ id, blob, used: Date.now() } satisfies StoredImage);
  });
}

export async function attachImage(file: File): Promise<ImageAttachment> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("Choose a PNG, JPEG or WebP image.");
  if (file.size > maxBytes) throw new Error("Choose an image under 8 MB.");
  const source = URL.createObjectURL(file);
  const image = new Image();
  let blob: Blob;
  try {
    image.src = source;
    await image.decode();
    const scale = Math.min(1, 2048 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not read this image.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error("Could not save this image.")), "image/png"));
  } finally {
    URL.revokeObjectURL(source);
  }
  if (blob.size > maxBytes) throw new Error("Choose a smaller screenshot.");
  const digest = crypto.subtle ? new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer())) : crypto.getRandomValues(new Uint8Array(16));
  const id = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  await persist(id, blob);
  return { id, name: (file.name.replace(/\.[^.]+$/, "").replace(/[\r\n]/g, " ").slice(0, 100) || "Screenshot") + ".png" };
}

function attachmentUrl(endpoint: string | undefined, id: string) {
  if (!endpoint || !/^[a-f0-9]{64}$/.test(id)) return;
  const url = new URL(endpoint, window.location.href);
  if (!["http:", "https:"].includes(url.protocol) || !/^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(url.hostname)) return;
  return endpoint.replace(/\/$/, "") + "/attachments/" + id;
}

export async function imageBlob(image: ImageAttachment, endpoint?: string): Promise<Blob> {
  const db = await openImages();
  const saved = await new Promise<StoredImage | undefined>((resolve, reject) => {
    const request = db.transaction("images").objectStore("images").get(image.id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  if (saved) {
    if (Date.now() - saved.used > 60000) await persist(image.id, saved.blob);
    return saved.blob;
  }
  const url = attachmentUrl(endpoint, image.id);
  if (url) {
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(5000) });
    if (response.ok && response.headers.get("Content-Type") === "image/png") {
      const blob = await response.blob();
      await persist(image.id, blob);
      return blob;
    }
  }
  throw new Error("Image is no longer available.");
}

export async function storeServerImage(endpoint: string | undefined, image: ImageAttachment) {
  const url = attachmentUrl(endpoint, image.id);
  if (!url) return undefined;
  const health = await fetch(endpoint!.replace(/\/$/, "") + "/health", { redirect: "error", signal: AbortSignal.timeout(3000) });
  if (!health.ok || !(await health.json()).localImages) return undefined;
  const blob = await imageBlob(image, endpoint);
  const response = await fetch(url, { method: "POST", body: blob, redirect: "error", signal: AbortSignal.timeout(5000) });
  if (!response.ok) return undefined;
  const { path } = await response.json();
  return typeof path === "string" ? path : undefined;
}
