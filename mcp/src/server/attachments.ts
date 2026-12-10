import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { ImageAttachment } from "../types.js";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const directory = () => resolve(process.env.AGENTATION_ATTACHMENTS_DIR || join(homedir(), ".agentation", "attachments"));
const maxBytes = 8 * 1024 * 1024;
const retention = 7 * 24 * 60 * 60 * 1000;
const pngHeader = Buffer.from("89504e470d0a1a0a", "hex");
let nextSweep = 0;
let sweeping: Promise<void> | undefined;

export function validImages(value: unknown): value is ImageAttachment[] | undefined {
  return value === undefined || (Array.isArray(value) && value.length <= 4 && value.every(image =>
    typeof image?.id === "string" && /^(?:[a-f0-9]{32}|[a-f0-9]{64})$/.test(image.id) &&
    typeof image.name === "string" && image.name.length > 0 && image.name.length <= 128));
}

async function removeExpired() {
  for (const entry of await readdir(directory())) {
    if (!/^[a-f0-9]{64}\.png$/.test(entry)) continue;
    const path = join(directory(), entry);
    const info = await stat(path).catch(() => undefined);
    if (info && info.mtimeMs < Date.now() - retention) await rm(path, { force: true });
  }
}

// These routes are served only by the loopback, local-storage server.
export async function handleAttachment(req: IncomingMessage, res: ServerResponse, pathname: string) {
  const match = /^\/attachments\/([a-f0-9]{64})$/.exec(pathname);
  const fail = (status: number) => { res.writeHead(status); res.end(); };
  if (!match) return fail(404);
  const path = join(directory(), match[1] + ".png");
  if (req.method === "GET") {
    const bytes = await readFile(path).catch(() => undefined);
    if (!bytes) return fail(404);
    res.writeHead(200, { "Content-Type": "image/png", "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" });
    res.end(bytes);
    return;
  }
  if (req.method !== "POST") return fail(405);
  if (req.headers["content-type"] !== "image/png") return fail(415);
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) return fail(413);
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  if (!bytes.subarray(0, 8).equals(pngHeader) || createHash("sha256").update(bytes).digest("hex") !== match[1]) return fail(400);
  await mkdir(directory(), { recursive: true, mode: 0o700 });
  if (Date.now() >= nextSweep && !sweeping) {
    sweeping = removeExpired().finally(() => {
      nextSweep = Date.now() + 60 * 60 * 1000;
      sweeping = undefined;
    });
  }
  await sweeping;
  // Atomic replacement also renews retention on each successful Copy.
  const temp = join(directory(), randomUUID() + ".tmp");
  try {
    await writeFile(temp, bytes, { mode: 0o600, flag: "wx" });
    await rename(temp, path);
  } finally {
    await rm(temp, { force: true });
  }
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ path }));
}
