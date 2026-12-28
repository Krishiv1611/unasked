import { describe, expect, it } from "vitest";
import { bag, examples, examplesForStep, jacket, leadPair, otherExamples, sharedMessage, sharedStep } from "@/lib/lesson";
import { mentionsAnswer, checkParts } from "@/lib/parts";

describe("the maths", () => {
  it("has the right answers", () => {
    expect(60 / 0.75).toBe(80);
    expect(80 * 0.75).toBe(60);
    expect(Math.round((600 / 1.2) * 100) / 100).toBe(500);
  });

  it.each([
    ["quarter-back", 60 + 60 / 4, 75],
    ["percent-as-dollars", 100 - 25, 75],
    ["sixty-is-original", 60 - 15, 45],
    ["sixty-is-saving", 60 * 4, 240],
    ["twenty-five-dollars", 60 + 25, 85],
    ["subtract-to-undo", 60 - 0.75, 59.25],
  ])("%s really gives the number on the paper", (id, value, shown) => {
    expect(value).toBe(shown);
    expect(examples.find((e) => e.id === id)?.working).toContain(String(shown));
  });
});

describe("the opening pair", () => {
  it("shares the wrong answer and the step, but not the thought or the reply", () => {
    const [a, b] = leadPair;
    expect(a.working).toMatch(/75$/);
    expect(b.working).toMatch(/75$/);
    expect(a.steps).toContain(sharedStep);
    expect(b.steps).toContain(sharedStep);
    expect(a.texted).not.toBe(b.texted);
    expect(a.reply).not.toBe(b.reply);
  });

  it("keeps the request fixed and swaps exactly one statement of reasoning", () => {
    const parts = Object.fromEntries(checkParts(sharedMessage).map((p) => [p.id, p.found]));
    expect(parts).toEqual({ place: true, attempt: false, request: true });
    for (const e of leadPair) {
      expect(e.texted).toMatch(/^[^.!?]+\.$/);
      const full = checkParts(`${sharedMessage} ${e.texted}`);
      expect(full.every((p) => p.found)).toBe(true);
    }
  });
});

describe("nothing we suggest gives the answer away", () => {
  it.each(examples.map((e) => [e.id, e] as const))("%s", (_id, e) => {
    for (const text of [e.thought, e.ask, e.texted, e.reply]) expect(mentionsAnswer(text, jacket.answer)).toBe(false);
  });

  it("keeps the last line out of the steps students see first", () => {
    for (const s of jacket.steps) expect(mentionsAnswer(s.text, jacket.answer)).toBe(false);
    expect(mentionsAnswer(jacket.lastLine.text, jacket.answer)).toBe(true);
    expect(mentionsAnswer(bag.problem + bag.attempt, bag.answer)).toBe(false);
  });

  it("replies with a question every time", () => {
    for (const e of examples) expect(e.reply.trim().endsWith("?")).toBe(true);
  });
});

describe("examples menu", () => {
  it("has six, with four behind the opening pair", () => {
    expect(examples).toHaveLength(6);
    expect(otherExamples).toHaveLength(4);
    expect(new Set(examples.map((e) => e.id)).size).toBe(6);
  });

  it("filters by step and offers everything when the step is unknown", () => {
    expect(examplesForStep(null)).toEqual([]);
    expect(examplesForStep("unsure")).toHaveLength(6);
    expect(examplesForStep(4).map((e) => e.id)).toEqual(["subtract-to-undo"]);
    for (const e of examples) for (const n of e.steps) expect(jacket.steps.some((s) => s.n === n)).toBe(true);
  });

  it("leaves out study cards D and F, so the test can see how the tool copes without them", () => {
    const all = examples.map((e) => `${e.working} ${e.thought} ${e.texted}`).join(" ").toLowerCase();
    expect(all).not.toMatch(/60\s*[×x*]\s*0?\.75|0\.75\s*[×x*]\s*60/);
    expect(all).not.toMatch(/pay(s|ing)? (25%|a quarter)/);
  });
});
