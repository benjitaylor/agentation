import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ImageAttachment } from "../../types";
import { imageBlob } from "../../utils/image-attachments";
import { originalSetTimeout } from "../../utils/freeze-animations";
import { IconClose, IconCopyAnimated } from "../icons";
import styles from "./styles.module.scss";

function ImagePreview({ url, onClose }: { url: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    // Escape closes the picture, not the note underneath it.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      // Closing before the node leaves hands focus back to the note.
      element.close();
    };
  }, []);
  return (
    <dialog ref={dialog} className={styles.imagePreview} onClick={onClose}>
      <img src={url} alt="" />
    </dialog>
  );
}

/** Click to enlarge; × to remove when the note is being edited. */
export function AttachmentThumb({ image, endpoint, onRemove }: {
  image: ImageAttachment;
  endpoint?: string;
  onRemove?: () => void;
}) {
  const [url, setUrl] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let active = true;
    let objectUrl = "";
    imageBlob(image, endpoint).then((blob) => {
      if (active) setUrl((objectUrl = URL.createObjectURL(blob)));
    }, () => {});
    return () => {
      active = false;
      URL.revokeObjectURL(objectUrl);
    };
  }, [image.id, endpoint]);
  return (
    <div className={styles.thumb}>
      <button type="button" className={styles.thumbImage} aria-label={`Preview ${image.name}`} disabled={!url} onClick={() => setOpen(true)}>
        {url && <img src={url} alt="" draggable={false} />}
      </button>
      {onRemove && (
        <button type="button" className={styles.thumbRemove} aria-label={`Remove ${image.name}`} onClick={onRemove}>
          <IconClose size={10} />
        </button>
      )}
      {open && <ImagePreview url={url} onClose={() => setOpen(false)} />}
    </div>
  );
}

/** A row in the copied-feedback handoff. */
export function AttachmentRow({ image, endpoint, label }: {
  image: ImageAttachment;
  endpoint?: string;
  label: string;
}) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <div className={styles.attachmentRow}>
      <AttachmentThumb image={image} endpoint={endpoint} />
      <span title={image.name}>{failed ? "Clipboard unavailable" : label}</span>
      <button
        type="button"
        className={styles.iconButton}
        aria-label="Copy image"
        onClick={() => navigator.clipboard.write([new ClipboardItem({ "image/png": imageBlob(image, endpoint) })]).then(() => {
          setCopied(true);
          originalSetTimeout(() => setCopied(false), 2000);
        }, () => setFailed(true))}
      >
        <IconCopyAnimated size={20} copied={copied} />
      </button>
    </div>
  );
}
