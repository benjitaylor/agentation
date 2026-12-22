/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it } from "vitest";
import type { Annotation } from "../types";
import { allocateFeedbackNumber, assignFeedbackNumbers, loadWebsiteFeedback, saveAnnotations } from "./storage";
import { generateWebsiteOutput } from "./generate-output";

function note(id: string, timestamp: number, extra: Partial<Annotation> = {}): Annotation {
  return { id, timestamp, x: 10, y: 20, element: "button", elementPath: "main > button", comment: id, ...extra };
}

describe("website feedback", () => {
  beforeEach(() => localStorage.clear());

  it("migrates notes in creation order and preserves metadata", () => {
    const now = Date.now();
    saveAnnotations("/settings", [note("third", now, { _syncedTo: "session" })]);
    saveAnnotations("/", [note("first", now - 2), note("second", now - 1), note("layout", now, { kind: "placement" })]);
    const groups = loadWebsiteFeedback();
    const numbers = [...groups.values()].flat().sort((a, b) => a.timestamp - b.timestamp).map(a => a.feedbackNumber!);
    expect(numbers[1]).toBe(numbers[0] + 1);
    expect(numbers[2]).toBe(numbers[1] + 1);
    expect(groups.get("/settings")![0]._syncedTo).toBe("session");
    expect(groups.get("/")!.length).toBe(2);
  });

  it("never reuses a deleted number and preserves local numbers on merge", () => {
    const first = allocateFeedbackNumber();
    saveAnnotations("/", [note("one", Date.now(), { feedbackNumber: first })]);
    expect(assignFeedbackNumbers([note("one", Date.now())], "/")[0].feedbackNumber).toBe(first);
    saveAnnotations("/", []);
    expect(allocateFeedbackNumber()).toBeGreaterThan(first);
  });

  it("keeps numbers and page URLs in grouped output", () => {
    const groups = new Map([["/", [note("home", Date.now(), { feedbackNumber: 1 })]],
      ["/settings", [note("settings", Date.now(), { feedbackNumber: 5 })]]]);
    const output = generateWebsiteOutput(groups, "forensic");
    expect(output).toContain("### 5. button");
    expect(output).toContain("## Page: /settings");
    expect(output).toContain("http://localhost:3000/settings");
    expect(generateWebsiteOutput(groups, "compact")).toContain("#5");
  });
});
