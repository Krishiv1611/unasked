import { describe, expect, it } from "vitest";
import { compose, composeLines, parseSteps, toPlain, HINT_LINE, type MessageInput } from "@/lib/message";
import { examples, examplesForStep, jacket } from "@/lib/lesson";
import { checkParts, mentionsAnswer } from "@/lib/parts";
import { canCopy, editIsBehind, emptyDraft, finalText, reduceDraft, type Draft, type DraftEvent } from "@/lib/draft";
import { helperLink, parseHelperHash } from "@/lib/helperLink";

const run = (events: DraftEvent[], start: Draft = emptyDraft, link: string | null = null) =>
  events.reduce((d, e) => reduceDraft(d, e, link), start);
const base: MessageInput = {
  problem: jacket.problem, steps: jacket.steps, place: 2, thought: null, ask: null,
  includeProblem: true, hintOnly: true, link: null,
};

describe("composing", () => {
  it("keeps the frame intact when changing the example thought and question", () => {
    const of = (i: number) => {
      const e = examples[i]!;
      return composeLines({ ...base, thought: { text: e.thought, source: "example" }, ask: { text: e.ask, source: "example" } });
    };
    const [a, b] = [of(0), of(1)];
    expect(a).toHaveLength(b.length);
    expect(a.filter((line, i) => toPlain([line]) !== toPlain([b[i]!]))).toHaveLength(1);
  });

  it("checks every offered jacket example or unsure choice with every visible copy option", () => {
    let count = 0;
    for (const place of [1, 2, 3, 4, "unsure"] as const) {
      for (const example of [...examplesForStep(place), null]) {
        const chosen = run([{ type: "place", place }, example ? { type: "example", example } : { type: "unsure" }]);
        const link = place === "unsure" ? null : helperLink("https://example.org", place);
        for (const includeProblem of [true, false]) for (const hintOnly of [true, false]) for (const includeLink of link ? [true, false] : [false]) {
          const draft = { ...chosen, includeProblem, hintOnly, includeLink };
          const text = finalText(draft, link);
          expect(canCopy(draft, link)).toBe(true);
          expect(mentionsAnswer(text, jacket.answer)).toBe(false);
          expect(text.includes(jacket.problem)).toBe(includeProblem);
          expect(text.includes(HINT_LINE)).toBe(hintOnly);
          expect(text.includes("https://")).toBe(includeLink);
          if (includeLink) expect(text.endsWith(link!)).toBe(true);
          expect(text).toContain(chosen.thought!.text);
          expect(text).toContain(chosen.ask!.text);
          count++;
        }
      }
    }
    expect(count).toBe(140);
  });

  it("reads naturally at the first step, a later step and no step", () => {
    expect(compose({ ...base, place: 1 })).toContain("Step 1 already loses me");
    expect(compose({ ...base, place: 3 })).toContain("I'm fine up to step 2. Step 3 loses me: “0.75x = 60”");
    expect(compose({ ...base, place: "unsure" })).toContain("I can't tell which step loses me.");
  });

  it("keeps a thought typed without a full stop apart from the question", () => {
    const text = compose({ ...base, thought: { text: "i halved it", source: "typed" }, ask: { text: "why is that wrong?", source: "typed" } });
    expect(text).toContain("i halved it. why is that wrong?");
  });

  it("adds no closing line to an empty message", () => {
    expect(compose({ ...base, place: null })).not.toContain(HINT_LINE);
    expect(compose({ ...base, place: null, includeProblem: false })).toBe("");
  });

  it("gives a complete, answer-free message for every step with every example and with 'not sure'", () => {
    let checked = 0;
    for (const place of [1, 2, 3, 4, "unsure"] as const) {
      for (const pick of [...examples.map((example) => ({ type: "example", example }) as DraftEvent), { type: "unsure" } as DraftEvent]) {
        for (const order of [[{ type: "place", place } as DraftEvent, pick], [pick, { type: "place", place } as DraftEvent]]) {
          const d = run(order);
          const text = finalText(d, null);
          expect(canCopy(d, null)).toBe(true);
          expect(mentionsAnswer(text, jacket.answer)).toBe(false);
          expect(checkParts(text, [jacket.problem, HINT_LINE]).filter((p) => !p.found), text).toEqual([]);
          checked++;
        }
      }
    }
    expect(checked).toBe(70);
  });
});

describe("the student owns the words", () => {
  const picked = run([{ type: "place", place: 2 }, { type: "example", example: examples[0]! }]);

  it("never replaces an edit when a choice changes, and says so", () => {
    const edited = reduceDraft(picked, { type: "edit", text: "my own words" });
    expect(editIsBehind(edited, null)).toBe(false);
    const changed = run([{ type: "place", place: 4 }, { type: "example", example: examples[5]! }, { type: "toggle", key: "hintOnly" }], edited);
    expect(finalText(changed, null)).toBe("my own words");
    expect(editIsBehind(changed, null)).toBe(true);
    expect(finalText(reduceDraft(changed, { type: "rebuild" }), null)).toContain("Step 4 loses me");
  });

  it("marks typed words as theirs and picked words as ours", () => {
    const sources = (d: Draft) => composeLines({ ...base, thought: d.thought, ask: d.ask }).flat().map((s) => s.source);
    expect(sources(picked)).toContain("example");
    expect(sources(reduceDraft(picked, { type: "thought", text: "I halved it" }))).toContain("typed");
  });

  it("won't offer to copy before there is something to say", () => {
    expect(canCopy(emptyDraft, null)).toBe(false);
    expect(canCopy(run([{ type: "place", place: 2 }]), null)).toBe(false);
    expect(canCopy(run([{ type: "place", place: 2 }, { type: "thought", text: "   " }]), null)).toBe(false);
    expect(canCopy(reduceDraft(picked, { type: "edit", text: "  " }), null)).toBe(false);
  });

  it("keeps the student's own problem when they look at the jacket and come back", () => {
    const own = run([{ type: "mode", mode: "own" }, { type: "ownProblem", text: "P" }, { type: "ownSteps", text: "a\nb" }, { type: "mode", mode: "jacket" }, { type: "mode", mode: "own" }]);
    expect([own.ownProblem, own.ownSteps]).toEqual(["P", "a\nb"]);
  });

  it("forgets a step that no longer exists", () => {
    const d = run([{ type: "mode", mode: "own" }, { type: "ownSteps", text: "a\nb\nc" }, { type: "place", place: 3 }, { type: "ownSteps", text: "a" }]);
    expect(d.place).toBeNull();
  });
});

describe("their own problem", () => {
  it("turns pasted lines into steps without doubling the numbers", () => {
    expect(parseSteps("1. add 3\n\n 2) x = 4\nStep 3: done\r\n0.75x = 60\n2x = 8").map((s) => s.text))
      .toEqual(["add 3", "x = 4", "done", "0.75x = 60", "2x = 8"]);
  });

  it("keeps the indents in code, and drops one shared by every line", () => {
    expect(parseSteps("  for n in x:\n      total = n\n  print(n)").map((s) => s.text)).toEqual(["for n in x:", "    total = n", "print(n)"]);
  });

  it("still asks for a hint when the problem box is blank", () => {
    expect(compose({ ...base, problem: "  ", place: null, steps: [], thought: { text: "I added", source: "typed" }, ask: null, hintOnly: true })).toContain(HINT_LINE);
  });

  it("works with no steps at all", () => {
    const d = run([{ type: "mode", mode: "own" }, { type: "ownProblem", text: "Why is the sky blue?" }, { type: "place", place: "unsure" }, { type: "unsure" }]);
    expect(canCopy(d, null)).toBe(true);
    expect(finalText(d, null)).toContain("The problem: Why is the sky blue?");
    expect(finalText(d, null)).toContain("I don't know where to start.");
    expect(checkParts(finalText(d, null), ["Why is the sky blue?", HINT_LINE]).every((p) => p.found)).toBe(true);
  });
});

describe("word check", () => {
  const found = (t: string, ignore: string[] = []) => checkParts(t, ignore).filter((p) => p.found).map((p) => p.id);
  it.each([
    ["i dont get it", []],
    ["i timesed 60 by 0.75", ["attempt"]],
    ["i minused the 15", ["attempt"]],
    ["then i halved it", ["attempt"]],
    ["help", []],
    ["I got 480.", []],
    ["i got 480 g. why is it wrong?", ["request"]],
    ["I took 20% of 600 away. I don't see why that's wrong. Can you give me a hint?", ["place", "attempt", "request"]],
    ["im lost at the 20%. i tried taking it off 600. what should i take it off instead?", ["place", "attempt", "request"]],
  ])("%s", (text, parts) => expect(found(text)).toEqual(parts));

  it("quotes the step that loses them, not the one they follow", () => {
    const [place] = checkParts(compose({ ...base, place: 2 }), [jacket.problem]);
    expect(place!.evidence).toMatch(/^Step 2 loses me/);
  });

  it("does not count the question mark in the problem itself", () => {
    expect(found(`The problem: ${jacket.problem}\ni dont get it`, [jacket.problem])).toEqual([]);
  });

  it("spots the answer but not lookalikes", () => {
    for (const t of ["$80", "it was 80.", "80, right?"]) expect(mentionsAnswer(t, "80"), t).toBe(true);
    for (const t of ["180", "0.80", "80.5", "800"]) expect(mentionsAnswer(t, "80"), t).toBe(false);
  });
});

describe("helper link", () => {
  it("round-trips the step and holds nothing else", () => {
    for (const s of jacket.steps) expect(parseHelperHash(new URL(helperLink("https://x.test", s.n)).hash)).toEqual({ step: s.n });
    const secret = "my private words";
    const link = helperLink("https://x.test", 2);
    const d = run([{ type: "place", place: 2 }, { type: "thought", text: secret }, { type: "toggle", key: "includeLink" }], emptyDraft, link);
    expect(finalText(d, link)).toContain(link);
    expect(decodeURIComponent(link)).not.toContain(secret);
  });

  it.each(["", "#", "#step=2", "#lesson=jacket&step=9", "#lesson=jacket&step=abc", "#lesson=other&step=2"])("ignores a broken link: %s", (h) =>
    expect(parseHelperHash(h)).toBeNull());
});
