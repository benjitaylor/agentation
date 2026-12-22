// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { PageFeedbackToolbarCSS } from "./index";
import { loadAnnotations } from "../../utils/storage";
import type { Annotation } from "../../types";

const originalPoint = document.elementFromPoint;
const originalStack = document.elementsFromPoint;
const root = () => document.querySelector("agentation-toolbar")!.shadowRoot! as unknown as HTMLElement;
const ui = () => within(root());
const shortcut = () => fireEvent.keyDown(document, { key: "l", ctrlKey: true, shiftKey: true });
const navigate = (path: string) => act(() => history.pushState(null, "", path));

async function addComment(comment: string) {
  const target = screen.getByTestId("target");
  document.elementFromPoint = () => target;
  document.elementsFromPoint = () => [target, document.body];
  fireEvent.click(target, { clientX: 150, clientY: 120 });
  fireEvent.change(ui().getByRole("textbox"), { target: { value: comment } });
  fireEvent.click(ui().getByRole("button", { name: "Add" }));
  await waitFor(() => expect(loadAnnotations<Annotation>(location.pathname).some(a => a.comment === comment)).toBe(true));
}

function mount(onCopy = vi.fn()) {
  const view = render(<><p data-testid="target">Target</p><PageFeedbackToolbarCSS onCopy={onCopy} copyToClipboard={false} /></>);
  return { ...view, onCopy };
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  history.replaceState(null, "", "/");
});
afterEach(() => {
  cleanup();
  document.elementFromPoint = originalPoint;
  document.elementsFromPoint = originalStack;
  vi.restoreAllMocks();
  history.replaceState(null, "", "/");
});

describe("quick browsing and shortcuts", () => {
  const switchMode = (target: Document | HTMLElement = document, key = "f") =>
    fireEvent.keyDown(target, { key, ctrlKey: true, shiftKey: true, composed: true });

  it("browses normally, preserves a draft across routes, and continues numbering", async () => {
    const navigateToNews = vi.fn(() => navigate("/news"));
    render(<>
      <p data-testid="target">Target</p>
      <button onClick={navigateToNews}>News</button>
      <input aria-label="Host search" />
      <PageFeedbackToolbarCSS />
    </>);

    expect(switchMode(screen.getByRole("textbox", { name: "Host search" }))).toBe(true);
    expect(ui().getByRole("button", { name: "Start feedback mode" })).toBeTruthy();
    switchMode();
    await addComment("Home saved");
    shortcut();
    await waitFor(() => expect(ui().getByText("Home saved")).toBeTruthy());

    // Start composing another note, then temporarily browse from its editor.
    const target = screen.getByTestId("target");
    fireEvent.click(target, { clientX: 150, clientY: 120 });
    const editor = ui().getByRole("textbox");
    fireEvent.change(editor, { target: { value: "Home draft" } });
    switchMode(editor);
    expect(ui().getByRole("button", { name: "Start feedback mode" })).toBeTruthy();
    expect(ui().getByText("Home saved")).toBeTruthy();
    expect(ui().queryByRole("textbox")).toBeNull();
    await waitFor(() => expect(root().querySelectorAll("[data-annotation-marker]")).toHaveLength(0));
    fireEvent.click(screen.getByRole("button", { name: "News" }));
    expect(navigateToNews).toHaveBeenCalledOnce();
    expect(location.pathname).toBe("/news");
    expect(ui().getByText("Home saved")).toBeTruthy();

    switchMode();
    await addComment("News note");
    switchMode();
    navigate("/");
    switchMode();
    await waitFor(() => expect((ui().getByRole("textbox") as HTMLTextAreaElement).value).toBe("Home draft"));
    fireEvent.click(ui().getByRole("button", { name: "Add" }));
    await waitFor(() => expect(loadAnnotations<Annotation>("/").map(a => a.feedbackNumber)).toEqual([1, 3]));
    expect(loadAnnotations<Annotation>("/news")[0].feedbackNumber).toBe(2);
  });

  it("resumes an unsaved edit without replacing the original comment until Save", async () => {
    mount();
    switchMode();
    await addComment("Original note");
    await waitFor(() => expect(root().querySelector('[data-annotation-marker]')).not.toBeNull());
    const marker = root().querySelector<HTMLButtonElement>('[data-annotation-marker]')!;
    fireEvent.click(marker);
    const editor = await waitFor(() => ui().getByRole("textbox"));
    fireEvent.change(editor, { target: { value: "Edited draft" } });
    switchMode(editor);
    expect(loadAnnotations<Annotation>("/")[0].comment).toBe("Original note");
    navigate("/news");
    navigate("/");
    switchMode();
    await waitFor(() => expect((ui().getByRole("textbox") as HTMLTextAreaElement).value).toBe("Edited draft"));
    fireEvent.click(ui().getByRole("button", { name: "Save" }));
    await waitFor(() => expect(loadAnnotations<Annotation>("/")[0].comment).toBe("Edited draft"));
    expect(loadAnnotations<Annotation>("/")[0].feedbackNumber).toBe(1);
  });

  it("records distinct shortcuts, avoids typing conflicts, persists across routes, and resets", async () => {
    const view = render(<><input aria-label="Host search" /><PageFeedbackToolbarCSS /></>);
    switchMode();
    fireEvent.click(ui().getByRole("button", { name: "Settings" }));
    fireEvent.click([...root().querySelectorAll("button")].find(button => button.textContent?.trim() === "Keyboard shortcuts" && !button.closest("[inert]"))!);
    const feedback = root().querySelector<HTMLInputElement>('input[aria-label="Toggle feedback mode shortcut"]')!;
    const comments = root().querySelector<HTMLInputElement>('input[aria-label="Toggle comments panel shortcut"]')!;
    fireEvent.focus(feedback);
    switchMode(feedback, "l");
    expect(ui().getByText("This shortcut is already in use.")).toBeTruthy();
    switchMode(feedback, "g");

    expect(ui().getByRole("button", { name: "Exit" }).getAttribute("aria-keyshortcuts")).toBe("Meta+Shift+G Control+Shift+G");
    fireEvent.focus(comments);
    fireEvent.keyDown(comments, { key: "m", ctrlKey: true, altKey: true, composed: true });
    expect(ui().getByRole("button", { name: "Comments" }).getAttribute("aria-keyshortcuts")).toBe("Meta+Alt+M Control+Alt+M");
    fireEvent.click([...root().querySelectorAll<HTMLButtonElement>('button[aria-label="Back to settings"]')].find(button => !button.closest("[inert]"))!);
    switchMode(document, "g");
    expect(ui().getByRole("button", { name: "Start feedback mode" })).toBeTruthy();

    navigate("/news");
    expect(switchMode()).toBe(true);
    expect(switchMode(screen.getByRole("textbox", { name: "Host search" }), "g")).toBe(true);
    fireEvent.keyDown(document, { key: "g", ctrlKey: true, shiftKey: true, repeat: true });
    expect(ui().getByRole("button", { name: "Start feedback mode" })).toBeTruthy();
    fireEvent.keyDown(document, { key: "m", ctrlKey: true, altKey: true });
    expect(ui().getByRole("heading", { name: "Comments" })).toBeTruthy();

    switchMode(document, "g");
    fireEvent.click(ui().getByRole("button", { name: "Settings" }));
    expect(root().querySelector("[data-agentation-comments-panel]")?.getAttribute("aria-hidden")).toBe("true");
    fireEvent.click([...root().querySelectorAll("button")].find(button => button.textContent?.trim() === "Keyboard shortcuts" && !button.closest("[inert]"))!);
    fireEvent.click([...root().querySelectorAll("button")].find(button => button.textContent?.trim() === "Reset defaults")!);
    expect(ui().getByRole("button", { name: "Exit" }).getAttribute("aria-keyshortcuts")).toBe("Meta+Shift+F Control+Shift+F");
    view.unmount();
    render(<PageFeedbackToolbarCSS />);
    expect(ui().getByRole("button", { name: "Start feedback mode" }).getAttribute("aria-keyshortcuts")).toBe("Meta+Shift+F Control+Shift+F");
  });
});

describe("website feedback", () => {
  it("keeps numbers through SPA navigation, deletion and remount", async () => {
    const view = mount();
    fireEvent.click(ui().getByRole("button", { name: "Start feedback mode" }));
    await addComment("Home first");
    await addComment("Home second");
    expect(loadAnnotations<Annotation>("/").map(a => a.feedbackNumber)).toEqual([1, 2]);

    navigate("/settings");
    await waitFor(() => expect(root().querySelectorAll("[data-annotation-marker]")).toHaveLength(0));
    await addComment("Settings first");
    expect(loadAnnotations<Annotation>("/settings")[0].feedbackNumber).toBe(3);

    navigate("/");
    await waitFor(() => expect(root().querySelectorAll("[data-annotation-marker]")).toHaveLength(2));
    shortcut();
    await waitFor(() => expect(ui().getByRole("button", { name: "Delete comment 2" })).toBeTruthy());
    fireEvent.click(ui().getByRole("button", { name: "Delete comment 2" }));
    await waitFor(() => expect(loadAnnotations<Annotation>("/").map(a => a.feedbackNumber)).toEqual([1]));

    navigate("/settings");
    await waitFor(() => expect(root().querySelectorAll("[data-annotation-marker]")).toHaveLength(1));
    await addComment("Settings next");
    expect(loadAnnotations<Annotation>("/settings").map(a => a.feedbackNumber)).toEqual([3, 4]);

    view.unmount();
    mount();
    fireEvent.click(ui().getByRole("button", { name: "Start feedback mode" }));
    await waitFor(() => expect(root().querySelectorAll("[data-annotation-marker]")).toHaveLength(2));
    expect([...root().querySelectorAll("[data-annotation-marker]")].map(a => a.getAttribute("aria-label"))).toEqual([
      expect.stringContaining("annotation 3"), expect.stringContaining("annotation 4"),
    ]);
    navigate("/");
    await waitFor(() => expect(root().querySelectorAll("[data-annotation-marker]")).toHaveLength(1));
    expect(root().querySelector("[data-annotation-marker]")?.getAttribute("aria-label")).toContain("annotation 1");
  });

  it("opens the panel, edits and deletes off-page notes and copies grouped feedback", async () => {
    const { onCopy } = mount();
    fireEvent.click(ui().getByRole("button", { name: "Start feedback mode" }));
    await addComment("Home note");
    navigate("/settings");
    await waitFor(() => expect(root().querySelectorAll("[data-annotation-marker]")).toHaveLength(0));
    await addComment("Settings note");

    shortcut();
    const panel = () => within(root().querySelector("[data-agentation-comments-panel]") as HTMLElement);
    expect(panel().getByText("Home note")).toBeTruthy();
    expect(panel().getByText("Settings note")).toBeTruthy();
    fireEvent.click(panel().getByRole("button", { name: /\/settings/ , expanded: true }));
    expect(panel().queryByText("Settings note")).toBeNull();
    fireEvent.click(panel().getByRole("button", { name: /\/settings/ , expanded: false }));
    fireEvent.click(panel().getByRole("button", { name: /Settings note/ }));
    await waitFor(() => expect(document.querySelector("agentation-toolbar")?.shadowRoot?.activeElement?.getAttribute("data-annotation-id")).toBeTruthy());
    fireEvent.click(panel().getByRole("button", { name: "Edit comment 1" }));
    fireEvent.change(panel().getByRole("textbox", { name: "Edit comment 1" }), { target: { value: "Edited home" } });
    fireEvent.click(panel().getByRole("button", { name: "Save" }));
    expect(loadAnnotations<Annotation>("/")[0].comment).toBe("Edited home");

    fireEvent.click(panel().getByRole("button", { name: "Copy all" }));
    await waitFor(() => expect(onCopy).toHaveBeenCalled());
    const all = onCopy.mock.calls.at(-1)![0] as string;
    expect(all).toContain("## Page: /\n");
    expect(all).toContain("## Page: /settings");
    expect(all).toContain("### 1.");
    expect(all).toContain("### 2.");
    expect(all).toContain("Edited home");
    fireEvent.click(panel().getByRole("button", { name: "Copy page /" }));
    await waitFor(() => expect(onCopy).toHaveBeenCalledTimes(2));
    const page = onCopy.mock.calls.at(-1)![0] as string;
    expect(page).toContain("Edited home");
    expect(page).not.toContain("Settings note");
    fireEvent.click(panel().getByRole("button", { name: "Delete comment 1" }));
    await waitFor(() => expect(loadAnnotations<Annotation>("/")).toEqual([]));
    shortcut();
    expect(root().querySelector("[data-agentation-comments-panel]")).toBeNull();
    fireEvent.click(ui().getByRole("button", { name: "Comments" }));
    fireEvent.click(ui().getByRole("button", { name: "Close comments" }));
    expect(root().querySelector("[data-agentation-comments-panel]")).toBeNull();
  });
});
