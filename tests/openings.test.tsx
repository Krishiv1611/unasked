import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RealOpenings, RealOpeningsLine } from "@/components/RealOpenings";
import { mix } from "@/components/RequestDots";
import { openings, supports, sums, trusted, type Openings } from "@/lib/openings";

afterEach(cleanup);
// Invented numbers, for these tests only.
const o: Openings = { sampled: 100, codable: 90, T: 10, A: 20, S: 20, V: 40, X: 10, modelsAgreed: 80, personChecked: 40, personAgreed: 34 };

it("saved counts, if any, add up and carry no words", () => {
  if (!openings) return;
  expect(sums(openings)).toBe(true);
  for (const v of Object.values(openings)) expect(Number.isInteger(v)).toBe(true);
});

describe("the number stays off the opening", () => {
  it.each([
    ["with no data", null],
    ["before a person has checked it", { ...o, personChecked: 0, personAgreed: 0 }],
    ["when the person disagreed too often", { ...o, personAgreed: 33 }],
    ["when it doesn't support our point", { ...o, T: 45, V: 5 }],
  ])("%s", (_n, data) => expect(render(<RealOpeningsLine data={data} />).container.textContent).toBe(""));

  it("and appears once all three hold", () => {
    expect(trusted(o) && supports(o)).toBe(true);
    expect(render(<RealOpeningsLine data={o} />).container.textContent).toMatch(/Of 90 real requests.*10 said what/);
  });
});

it("tells readers when it went against us, and who did the counting", () => {
  expect(render(<RealOpenings data={{ ...o, T: 50, A: 10, S: 10, V: 20 }} />).container.textContent).toMatch(/went against what we expected/);
  cleanup();
  const text = render(<RealOpenings data={{ ...o, personChecked: 0, personAgreed: 0 }} />).container.textContent;
  expect(text).toMatch(/A person hasn’t checked them yet/);
  expect(text).toMatch(/at least 20 messages/);
});

it("gives every request its own dot", () => {
  for (const n of [139, 140, 90, 7, 1]) expect(new Set(mix(n)).size).toBe(n);
});
