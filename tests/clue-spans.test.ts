import { expect, it } from "vitest";
import { clueSpans } from "@/lib/clue";

it("distinguishes repeated words without changing whitespace", () => {
  expect(clueSpans(" 12\t12\nleft? ")).toEqual([
    { start: 1, end: 3 }, { start: 4, end: 6 }, { start: 7, end: 12 }
  ]);
});
it("preserves mixed scripts, a joined emoji and attached punctuation", () => {
  const text = "मैंने  👩🏽‍🏫\n12.5%\u00a0लिया?";
  expect(clueSpans(text).map(s => text.slice(s.start, s.end)))
    .toEqual(["मैंने", "👩🏽‍🏫", "12.5%", "लिया?"]);
});
it("offers the feature only within the agreed bounds", () => {
  for (const text of ["", "   ", "help", "没有空格", "a ".repeat(41), "x ".concat("a".repeat(49))])
    expect(clueSpans(text)).toEqual([]);
  expect(clueSpans("a ".repeat(40))).toHaveLength(40);
  expect(clueSpans("x " + "a".repeat(48))).toHaveLength(2);
});
