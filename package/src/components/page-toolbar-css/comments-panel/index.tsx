import { useState, type CSSProperties } from "react";
import type { Annotation } from "../../../types";
import styles from "./styles.module.scss";

type CommentsPanelProps = {
  groups: ReadonlyMap<string, Annotation[]>;
  pathname: string;
  isDarkMode: boolean;
  style?: CSSProperties;
  enableKeyboardShortcuts?: boolean;
  keyboardShortcut: string;
  hidden?: boolean;
  onClose: () => void;
  onCopyAll: () => void | boolean | Promise<boolean>;
  onCopyPage: (path: string) => void | boolean | Promise<boolean>;
  onNavigate: (path: string, annotationId?: string) => void;
  onEdit: (path: string, id: string, comment: string) => void;
  onDelete: (path: string, id: string) => void;
};

export function CommentsPanel({
  groups, pathname, isDarkMode, style, enableKeyboardShortcuts = true, keyboardShortcut, hidden = false,
  onClose, onCopyAll, onCopyPage, onNavigate, onEdit, onDelete,
}: CommentsPanelProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const pages = [...groups].filter(([, comments]) => comments.length > 0);
  const count = pages.reduce((total, [, comments]) => total + comments.length, 0);

  function togglePage(path: string) {
    setCollapsed(previous => {
      const next = new Set(previous);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  function saveComment(path: string, id: string) {
    if (!draft.trim()) return;
    onEdit(path, id, draft.trim());
    setEditing(null);
  }

  async function copyFeedback(path?: string) {
    try {
      const result = await (path === undefined ? onCopyAll() : onCopyPage(path));
      if (result === false) return;
      const key = path ?? "__all__";
      setCopied(key);
      window.setTimeout(() => setCopied(previous => previous === key ? null : previous), 1600);
    } catch {
      setCopied(null);
    }
  }

  return (
    <section
      className={`${styles.panel} ${isDarkMode ? "" : styles.light}`}
      style={hidden ? { ...style, display: "none" } : style}
      aria-label="Comments"
      aria-hidden={hidden}
      data-agentation-comments-panel
      data-feedback-toolbar
      onKeyDown={event => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          if (editing) setEditing(null);
          else onClose();
        }
      }}
    >
      <header className={styles.header}>
        <div className={styles.title}>
          <h2>Comments</h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close comments">×</button>
        </div>
        <p>{count} {count === 1 ? "comment" : "comments"} across {pages.length} {pages.length === 1 ? "page" : "pages"}</p>
        <button type="button" className={styles.copyAll} onClick={() => void copyFeedback()} disabled={!count}>{copied === "__all__" ? "Copied" : "Copy all"}</button>
      </header>
      <div className={styles.groups}>
        {!count && <p className={styles.empty}>No comments yet. Add an annotation to start collecting feedback.</p>}
        {pages.map(([path, comments]) => (
          <section className={styles.group} key={path}>
            <div className={styles.pageHeader}>
              <button
                type="button"
                className={styles.pageToggle}
                aria-expanded={!collapsed.has(path)}
                onClick={() => togglePage(path)}
              >
                <span aria-hidden="true">{collapsed.has(path) ? "›" : "⌄"}</span> {path}
              </button>
              {path === pathname
                ? <span className={styles.current}>Current</span>
                : <button type="button" className={styles.smallButton} onClick={() => onNavigate(path)} aria-label={`Open page ${path}`}>Open ↗</button>}
              <button type="button" className={styles.smallButton} onClick={() => void copyFeedback(path)} aria-label={`Copy page ${path}`}>{copied === path ? "Copied" : "Copy page"}</button>
            </div>
            {!collapsed.has(path) && comments.map(comment => (
              <div className={styles.comment} key={comment.id}>
                <span className={`${styles.number} ${comment.isMultiSelect ? styles.multiNumber : ""}`}>{comment.feedbackNumber ?? "–"}</span>
                {editing === comment.id ? (
                  <div className={styles.editor}>
                    <textarea
                      aria-label={`Edit comment ${comment.feedbackNumber ?? ""}`}
                      value={draft}
                      onChange={event => setDraft(event.target.value)}
                    />
                    <div className={styles.actions}>
                      <button type="button" className={styles.smallButton} onClick={() => setEditing(null)}>Cancel</button>
                      <button type="button" className={styles.smallButton} disabled={!draft.trim()} onClick={() => saveComment(path, comment.id)}>Save</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button type="button" className={styles.commentBody} onClick={() => onNavigate(path, comment.id)}>
                      <span className={styles.element} title={comment.element}>{comment.element}</span>
                      <span className={styles.text}>{comment.comment}</span>
                    </button>
                    <div className={styles.actions}>
                      <button type="button" className={styles.iconButton} aria-label={`Edit comment ${comment.feedbackNumber ?? ""}`} title="Edit" onClick={() => {
                        setDraft(comment.comment);
                        setEditing(comment.id);
                      }}>✎</button>
                      <button type="button" className={styles.iconButton} aria-label={`Delete comment ${comment.feedbackNumber ?? ""}`} title="Delete" onClick={() => onDelete(path, comment.id)}>
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 10v7M14 10v7" /></svg>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </section>
        ))}
      </div>
      <footer className={styles.footer}>
        <span>Click a comment to locate its marker</span>
        {enableKeyboardShortcuts && <kbd>{keyboardShortcut}</kbd>}
      </footer>
    </section>
  );
}
