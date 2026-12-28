import { expect, it } from "vitest";
import { grapes, tank } from "@/lib/pairs";
import { mentionsAnswer } from "@/lib/parts";

it("gives both cards the same wrong answer and the same written working", () => {
  expect(12 / (2 / 3)).toBeCloseTo(Number(grapes.answer));
  for (const c of grapes.cards) expect(c.thought).toContain(`12 × 3 = ${grapes.wrong}`);
  expect(grapes.cards[0].listenFor).not.toBe(grapes.cards[1].listenFor);
});

it("keeps the right answers off the student sheets", () => {
  expect(45 / 0.75).toBe(Number(tank.answer));
  for (const t of [grapes.problem, ...grapes.cards.map((c) => c.thought)]) expect(mentionsAnswer(t, grapes.answer)).toBe(false);
  for (const t of [tank.problem, tank.thought]) expect(mentionsAnswer(t, tank.answer)).toBe(false);
});
