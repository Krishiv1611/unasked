import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { AttemptPicture, groups } from "@/components/AttemptPicture";
import { AttemptTable } from "@/components/AttemptTable";

const counts = (people: number, matchFirst: number, matchSecond: number, gained: number, lost: number) => ({ people, matchFirst, matchSecond, gained, lost });

it("splits people into four groups that always add up", () => {
  expect(groups(counts(12, 3, 9, 7, 1))).toEqual({ both: 2, gained: 7, lost: 1, neither: 2 });
  for (const c of [counts(6, 0, 6, 6, 0), counts(6, 0, 0, 0, 0), counts(5, 5, 0, 0, 5)]) {
    const g = groups(c);
    expect(g.both + g.gained + g.lost + g.neither).toBe(c.people);
    expect(Math.min(...Object.values(g))).toBeGreaterThanOrEqual(0);
  }
});

it("draws one line for each person", () => {
  const { container } = render(<AttemptPicture messages={counts(12, 3, 9, 7, 1)} />);
  expect(container.querySelectorAll(".pair-person")).toHaveLength(12);
  expect(container.querySelectorAll(".pair-person i:first-child[data-clear]")).toHaveLength(3);
  expect(container.querySelectorAll(".pair-person i:last-child[data-clear]")).toHaveLength(9);
});

it("claims no comparison when the sorting isn't reported, and points to the log", () => {
  const { container } = render(<AttemptTable results={{ ranOn: "test day", people: 9, right: 3, noAnswer: 1, wrong: [{ answer: "75", people: 5 }], messages: null, tooFew: false, unreported: { people: 6, send: { first: 1, second: 5, neither: 0 } } }} />);
  const text = container.textContent!;
  expect(text).toMatch(/5 would send/);
  expect(text).not.toMatch(/clearer and|passes the bar|haven’t been sorted|matched/i);
  expect(container.querySelector('a[href="/attempt-method.txt"]')).toBeTruthy();
});
