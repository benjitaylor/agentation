export type ShortcutAction = "feedback" | "comments";
export type ShortcutBindings = Record<ShortcutAction, string>;

export const DEFAULT_SHORTCUT_BINDINGS: ShortcutBindings = {
  feedback: "Mod+Shift+F",
  comments: "Mod+Shift+L",
};

const bindingPattern = /^Mod\+(Shift|Alt)\+[A-Z]$/;

export function loadShortcutBindings(value: unknown): ShortcutBindings {
  if (!value || typeof value !== "object") return { ...DEFAULT_SHORTCUT_BINDINGS };
  const saved = value as Partial<ShortcutBindings>;
  const feedback = typeof saved.feedback === "string" && bindingPattern.test(saved.feedback)
    ? saved.feedback : DEFAULT_SHORTCUT_BINDINGS.feedback;
  const comments = typeof saved.comments === "string" && bindingPattern.test(saved.comments)
    ? saved.comments : DEFAULT_SHORTCUT_BINDINGS.comments;
  if (feedback === comments) return { ...DEFAULT_SHORTCUT_BINDINGS };
  return { feedback, comments };
}

export function shortcutFromEvent(
  event: Pick<KeyboardEvent, "key" | "code" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey">,
): string | null {
  if ((!event.ctrlKey && !event.metaKey) || event.shiftKey === event.altKey) return null;
  let key = event.key.toUpperCase();
  if (!/^[A-Z]$/.test(key)) {
    if (!/^Key[A-Z]$/.test(event.code)) return null;
    key = event.code.slice(3);
  }
  return `Mod+${event.shiftKey ? "Shift" : "Alt"}+${key}`;
}

export function formatShortcut(binding: string): string {
  return binding.replace("Mod+", "Cmd/Ctrl+");
}

export function ariaShortcut(binding: string): string {
  return `${binding.replace("Mod+", "Meta+")} ${binding.replace("Mod+", "Control+")}`;
}

export function shortcutTitle(binding: string): string {
  const [, modifier, key] = binding.split("+");
  return `⌘${modifier === "Shift" ? "⇧" : "⌥"}${key} / Ctrl+${modifier}+${key}`;
}
