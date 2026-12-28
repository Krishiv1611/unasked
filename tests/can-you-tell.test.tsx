import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CanYouTell } from "@/components/CanYouTell";
import saved from "@/data/attempt-messages.json";
import type { AttemptCode } from "@/lib/study/attempt";
import { toPublishPairs, type RealPair } from "@/lib/study/attemptMessages";

beforeEach(() => { window.scrollTo = vi.fn() as never; });
afterEach(cleanup);

// Invented people, for these tests only.
const person = (i: number, more: Partial<AttemptCode> = {}): AttemptCode => ({
  kind: "attempt", id: `p${i}`, answer: "75", right: false, first: `first ${i}`, thought: `thought ${i}`, second: `second ${i}`, send: "second", why: "private", ...more,
});
const people = (n: number) => Array.from({ length: n }, (_, i) => person(i));
const pairs = (n: number): RealPair[] => Array.from({ length: n }, (_, i) => ({ first: `first ${i}`, thought: `thought ${i}`, second: `second ${i}` }));
const press = (n: RegExp) => userEvent.click(screen.getByRole("button", { name: n }));

it("publishes only the three texts, for exactly the people we compared", () => {
  const list = [...people(6), person(8, { right: true }), person(9, { second: " " })];
  const out = toPublishPairs(list);
  expect(out).toHaveLength(6);
  for (const p of out) expect(Object.keys(p).sort()).toEqual(["first", "second", "thought"]);
  expect(toPublishPairs([...list].reverse())).toEqual(out);
  expect(JSON.stringify(out)).not.toMatch(/private|p\d/);
});

it("publishes nothing when there are too few to compare", () => expect(toPublishPairs(people(4))).toEqual([]));

it("doesn't say which message it is until the visitor has answered", async () => {
  render(<CanYouTell pairs={pairs(5)} />);
  expect(document.body.textContent).toContain("first 0");
  expect(document.body.textContent).not.toMatch(/with unasked|thought 0|second 0|own words/i);
  await press(/can.t tell yet/i);
  expect(document.body.textContent).toMatch(/thought 0/);
  expect(document.body.textContent).toMatch(/second 0/);
});

it("counts only the ones the visitor knew and got right, for each kind of message", async () => {
  render(<CanYouTell pairs={pairs(5)} />);
  // Shown in turn: first, second, first, second, first.
  for (const [knew, right] of [[true, true], [true, true], [true, false], [true, true], [false, false]]) {
    await press(knew ? /i know what they did/i : /can.t tell yet/i);
    if (knew) await press(right ? /^yes$/i : /^no$/i);
    await press(/next message|see how you did/i);
  }
  expect(document.body.textContent).toContain("In their own words: you could tell 1 of 3.");
  expect(document.body.textContent).toContain("With Unasked: 2 of 2.");
});

it("shows what people typed as plain text", () => {
  render(<CanYouTell pairs={[{ first: "<b>hi</b>\nline two 🙂", thought: "t", second: "s" }, ...pairs(4)]} />);
  expect(document.querySelector(".bubble")!.textContent).toBe("<b>hi</b>\nline two 🙂");
});

it("keeps names and answers out of whatever is saved", () => {
  if (saved !== null) for (const p of saved as RealPair[]) expect(Object.keys(p).sort()).toEqual(["first", "second", "thought"]);
});
