import BothPage from "@/app/try/both/page";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ask } from "@/components/Ask";
import { Opening } from "@/components/Opening";
import { pictured } from "@/components/Picture";
import { cases } from "@/lib/cases";
import { openings, range } from "@/lib/openings";
import { checkParts } from "@/lib/parts";

beforeEach(() => {
  window.sessionStorage.clear();
  window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as never;
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn() as never;
});
afterEach(cleanup);
const button = (n: RegExp) => screen.getByRole("button", { name: n });
const attempt = (t: string) => checkParts(t).find((p) => p.id === "attempt")!;

describe.each(cases.map((c) => [c.id, c] as const))("%s", (_id, c) => {
  it("never gives the answer away, and lights a real line", () => {
    for (const s of c.students) for (const t of [s.working, s.texted, s.pictured, s.reply, s.helps, s.not]) expect(t).not.toMatch(c.answer);
    expect(c.message).not.toMatch(c.answer);
    expect(c.lines.some((l) => l.n === c.lit)).toBe(true);
    if (c.lastLine) expect(c.lastLine.text).toMatch(c.answer);
  });

  it("has one vague message and two clear thoughts", () => {
    expect(attempt(c.message).found && !attempt(c.message).vague).toBe(false);
    for (const s of c.students) {
      expect(attempt(s.texted)).toMatchObject({ found: true, vague: false });
      expect(s.reply.endsWith("?")).toBe(true);
    }
  });
});

it("explains a miss by describing the student who actually wrote", () => {
  // Reply i is shown as a miss when student 1 - i wrote. Each line must be true of that writer.
  const about = [
    ["never put a quarter back", "never turned a percent into dollars"],
    ["only one trip round the loop", "knows the loop visits every number"],
    ["two pushes are balancing", "never mentioned a push"],
  ];
  cases.forEach((c, i) => c.students.forEach((s, j) => expect(s.not).toContain(about[i]![j])));
});

it("keeps both ideas in view and moves the spotlight with the sentence", async () => {
  const user = userEvent.setup();
  render(<Opening />);
  await user.click(button(/can.t tell yet/i));
  await user.click(button(/missing sentence/i));
  const active = () => document.querySelector('.spot [data-active="true"]')!.textContent;
  expect(document.querySelectorAll(".spot .picture")).toHaveLength(2);
  expect(active()).toContain(cases[0]!.students[0].pictured);
  await user.click(document.querySelector<HTMLElement>("button.reply")!);
  await user.click(button(/swap that/i));
  expect(active()).toContain(cases[0]!.students[1].pictured);
  expect(document.querySelectorAll('.spot [aria-hidden="true"].mind')).toHaveLength(1);
});

it("has a drawing for every student", () => {
  expect(cases.flatMap((c) => c.students.map((s) => s.id)).filter((id) => !pictured.includes(id))).toEqual([]);
});

it("takes the coding case along to the editor, but never over someone's own draft", async () => {
  const user = userEvent.setup();
  const go = async () => {
    render(<Opening />);
    await user.click(button(/^Coding$/));
    await user.click(button(/can.t tell yet/i));
    await user.click(button(/missing sentence/i));
    await user.click(document.querySelector<HTMLElement>("button.reply")!);
    await user.click(button(/swap that/i));
    const link = screen.getByRole("link", { name: /one who.s stuck/i });
    link.addEventListener("click", (e) => e.preventDefault());
    await user.click(link);
    cleanup();
    render(<Ask />);
  };
  await go();
  expect(screen.getByLabelText<HTMLTextAreaElement>("The problem").value).toBe(cases[1]!.problem);
  expect(screen.getByRole("radio", { name: /total = n/ }).closest("label")!.textContent).toContain("    total = n");
  await user.clear(screen.getByLabelText("The problem"));
  await user.type(screen.getByLabelText("The problem"), "My own question");
  cleanup();
  await go();
  expect(screen.getByLabelText<HTMLTextAreaElement>("The problem").value).toBe("My own question");
});

it("runs the code it shows", () => {
  let total = 0;
  for (const n of [1, 2, 3]) total = n;
  expect(cases[1]!.problem).toContain(`It prints ${total}`);
});

it("shows every subject from the start and plays each one the same way", async () => {
  const user = userEvent.setup();
  render(<Opening />);
  for (const c of cases) expect(button(new RegExp(`^${c.tab}$`)).getAttribute("aria-pressed")).toBe(String(c.id === "jacket"));
  for (const c of cases) {
    if (c.id !== "jacket") await user.click(button(new RegExp(`^${c.tab}$`)));
    expect(document.querySelector(".bubble")!.textContent).toBe(c.message);
    await user.click(button(/can.t tell yet/i));
    await user.click(button(/missing sentence/i));
    await user.click(screen.getByRole("button", { name: c.students[0].reply }));
    const states = () => [...document.querySelectorAll<HTMLElement>("button.reply")].map((r) => r.dataset.state);
    expect(states()).toEqual(["helps", "not"]);
    expect(document.querySelectorAll(".verdict")[1]!.textContent).toBe(c.students[1].not);
    await user.click(button(/swap that one/i));
    expect(states()).toEqual(["not", "helps"]);
  }
});

describe("vague attempts", () => {
  it.each(["I tried something", "i tried everything but it doesnt work", "I did the maths", "I tried really hard", "i thought it was right", "ive tried loads of ways", "I tried step 2"])("asks what: %s", (t) =>
    expect(attempt(t)).toMatchObject({ found: true, vague: true }));
  it.each(["i tried doubling it", "I halved it", "i timesed 60 by 0.75", "i thought it was the old price", "I tried 45", "I don't have my own idea about it yet.", "I tried something. then i added the 15"])("accepts: %s", (t) =>
    expect(attempt(t)).toMatchObject({ found: true, vague: false }));
});

it("gives a sensible margin for the real count", () => {
  expect(range(6, 139)).toEqual([2, 9]);
  expect(range(0, 50)[0]).toBe(0);
  if (openings) expect(openings.sampled).toBe(150);
});

it("offers a second experiment after swapping and leaves my saved text alone", async () => {
  const user = userEvent.setup();
  render(<Ask />);
  await user.click(screen.getByRole("radio", { name: /my own problem/i }));
  await user.type(screen.getByLabelText("The problem"), "My own question");
  cleanup();
  render(<Opening />);
  expect(screen.queryByRole("link", { name: /ask both/i })).toBeNull();
  for (const name of [/can.t tell yet/i, /missing sentence/i, /when you added a quarter back/i, /swap that one/i])
    await user.click(button(name));
  expect(screen.getByRole("link", { name: /one who.s stuck/i }).getAttribute("href")).toBe("/ask");
  expect(screen.getByRole("link", { name: /play it with a friend/i }).getAttribute("href")).toBe("/try");
  const link = screen.getByRole("link", { name: /ask both/i });
  expect(link.getAttribute("href")).toBe("/try/both");
  link.addEventListener("click", e => e.preventDefault());
  await user.click(link);
  cleanup();
  render(<BothPage />);
  await user.click(button(/what did you count/i));
  const write = screen.getByRole("link", { name: "Write my own question" });
  write.addEventListener("click", e => e.preventDefault());
  await user.click(write);
  cleanup();
  render(<Ask />);
  expect(screen.getByLabelText<HTMLTextAreaElement>("The problem").value).toBe("My own question");
});
