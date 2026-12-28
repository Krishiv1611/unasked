import { describe, expect, it } from "vitest";
import { canCopy, draftSteps, emptyDraft, finalText, reduceDraft, type Draft, type DraftEvent } from "@/lib/draft";
import { HINT_LINE, parseSteps } from "@/lib/message";
import { checkParts } from "@/lib/parts";

const run = (events: DraftEvent[], start: Draft = emptyDraft) => events.reduce((d, e) => reduceDraft(d, e), start);
const own = (steps: string, ...rest: DraftEvent[]) =>
  run([{ type: "mode", mode: "own" }, { type: "ownProblem", text: "Solve it" }, { type: "ownSteps", text: steps }, ...rest]);
const pointedAt = (d: Draft) => draftSteps(d).find((s) => s.n === d.place)?.text ?? null;

describe("pasted steps keep the student's maths", () => {
  it.each([
    ["12 : 4 = 3", "12 : 4 = 3"],
    ["3 : 5 = 6 : 10", "3 : 5 = 6 : 10"],
    ["1.5x = 3", "1.5x = 3"],
    ["2 (x + 1) = 6", "2 (x + 1) = 6"],
    ["-3 < x", "-3 < x"],
    ["1. 3x = 9", "3x = 9"],
    ["2) x = 3", "x = 3"],
    ["Step 3: x = 3", "x = 3"],
    ["step 4 - check", "step 4 - check"],
  ])("%s", (raw, kept) => expect(parseSteps(raw).map((s) => s.text)).toEqual([kept]));
});

describe("the chosen step follows its own words", () => {
  const start = own("a = 1\nb = 2\nc = 3", { type: "place", place: 2 });

  it("when a line is added above it", () =>
    expect(pointedAt(reduceDraft(start, { type: "ownSteps", text: "zero\na = 1\nb = 2\nc = 3" }))).toBe("b = 2"));
  it("when a line above it is removed", () =>
    expect(pointedAt(reduceDraft(start, { type: "ownSteps", text: "b = 2\nc = 3" }))).toBe("b = 2"));
  it("while that line itself is being edited", () =>
    expect(pointedAt(reduceDraft(start, { type: "ownSteps", text: "a = 1\nb = 25\nc = 3" }))).toBe("b = 25"));
  it("and is cleared when that line is deleted, rather than moving to another", () =>
    expect(reduceDraft(start, { type: "ownSteps", text: "a = 1\nc = 3" }).place).toBeNull());
  it("and is cleared when everything is replaced", () =>
    expect(reduceDraft(start, { type: "ownSteps", text: "p\nq\nr\ns" }).place).toBeNull());
  it("stays put when identical lines make it ambiguous", () =>
    expect(reduceDraft(own("x\nx\nx", { type: "place", place: 2 }), { type: "ownSteps", text: "x\nx\nx\ny" }).place).toBe(2));
});

describe("word check on an unfamiliar problem", () => {
  it("isn't confused by a very short problem", () => {
    const d = run([{ type: "mode", mode: "own" }, { type: "ownProblem", text: "i" }, { type: "ownSteps", text: "one\ntwo" }, { type: "place", place: 2 }, { type: "thought", text: "i tried doubling it" }, { type: "ask", text: "why is it wrong?" }]);
    expect(checkParts(finalText(d, null), ["i", HINT_LINE]).map((p) => p.found)).toEqual([true, true, true]);
  });

  it("handles a huge paste quickly and still gives a message", () => {
    const line = "x".repeat(4000);
    const d = own(Array.from({ length: 500 }, (_, i) => `${line}${i}`).join("\n"), { type: "place", place: 1 }, { type: "thought", text: "i tried it ".repeat(2000) });
    const t = performance.now();
    checkParts(finalText(d, null), [d.ownProblem]);
    expect(performance.now() - t).toBeLessThan(500);
    expect(canCopy(d, null)).toBe(true);
  });
});
