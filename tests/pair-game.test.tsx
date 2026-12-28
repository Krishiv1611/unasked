import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PairGame } from "@/components/PairGame";
import { ReadReal } from "@/components/ReadReal";
import { dealOf, gameLink, games, nextNumber, NUMBERS, outcome, parseGame } from "@/lib/pairGame";

const grapes = games[0]!;
import { toPublish } from "@/lib/study/published";

beforeEach(() => { window.sessionStorage.clear(); window.scrollTo = vi.fn() as never; window.location.hash = ""; });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const button = (n: RegExp) => screen.getByRole("button", { name: n });
const page = () => document.body.textContent!;

it("offers the solo scene to someone playing alone", () => {
  render(<PairGame />);
  expect(screen.getByRole("link", { name: "On your own? Ask both classmates" }).getAttribute("href")).toBe("/try/both");
});

describe("game numbers", () => {
  it("deal all eight cards about equally and always restore the same one from a link", () => {
    const all = Array.from({ length: NUMBERS }, (_, i) => 1000 + i);
    for (let deal = 0; deal < 8; deal++) expect(Math.abs(all.filter((n) => dealOf(n).deal === deal).length / NUMBERS - 1 / 8)).toBeLessThan(0.01);
    for (const n of all) expect(parseGame(new URL(gameLink("https://x.test", n)).hash)).toBe(n);
  });

  it("play every problem once before repeating one, and never deal the same card twice running", () => {
    for (let run = 0; run < 40; run++) {
      const played: number[] = [];
      for (let i = 0; i < 20; i++) {
        const { deal } = dealOf(nextNumber(Math.random, played.slice(-7)));
        expect(deal).not.toBe(played.at(-1));
        played.push(deal);
      }
      expect(played.slice(0, 4).map((d) => d >> 1)).toEqual([0, 1, 2, 3]);
      expect(new Set(played.slice(0, 7)).size).toBe(7);
    }
  });

  it("give both cards of a problem the same thing to tell, and different thoughts", () => {
    for (const g of games) {
      expect(g.cards.A.thought).not.toBe(g.cards.B.thought);
      expect(g.cards.A.pick).not.toBe(g.cards.B.pick);
      expect(g.tell.length).toBeGreaterThan(5);
    }
  });

  it("reject broken links and ignore a page without one", () => {
    for (const h of ["#game=", "#game=12", "#game=99999", "#game=abcd", "#game=12.5"]) expect(parseGame(h), h).toBe("bad");
    expect(parseGame("")).toBeNull();
  });

  it("cover every outcome", () =>
    expect([outcome("A", "A"), outcome("A", "B"), outcome("B", "B"), outcome("B", "unsure")]).toEqual(["match", "miss", "match", "both"]));
});

describe("playing on one phone", () => {
  async function toPick(user: ReturnType<typeof userEvent.setup>) {
    render(<PairGame />);
    await user.click(button(/give me a card/i));
    const card = (["A", "B"] as const).find((id) => page().includes(grapes.cards[id].thought))!;
    await user.type(screen.getByRole("textbox"), "i got 36, help");
    await user.click(button(/pass the phone/i));
    for (const id of ["A", "B"] as const) expect(page()).not.toContain(grapes.cards[id].thought);
    for (const id of ["A", "B"] as const) expect(page()).not.toContain(grapes.cards[id].pick);
    expect(page()).toContain("i got 36, help");
    await user.type(screen.getByRole("textbox"), "is 12 eaten or left?");
    await user.click(button(/that.s my question/i));
    return card;
  }

  it("hides the thoughts until a question is written, then shows a match", async () => {
    const user = userEvent.setup();
    const card = await toPick(user);
    await user.click(button(new RegExp(grapes.cards[card].pick.slice(0, 22))));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("You could tell");
    await user.click(button(/another card/i));
    expect(page()).toContain("look away");
    for (const g of games) for (const id of ["A", "B"] as const) expect(page()).not.toContain(g.cards[id].thought);
    await user.click(button(/show my card/i));
    expect(page()).toContain(games[1]!.problem);
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("");
  });

  it("offers a one-sentence change after 'could be either', and keeps the message and card", async () => {
    const user = userEvent.setup();
    const card = await toPick(user);
    await user.click(button(/could be either/i));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("The message fits both");
    await user.click(button(/change one sentence/i));
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("i got 36, help");
    expect(page()).toContain(grapes.cards[card].thought);
  });

  it("keeps a clue for this read only and never turns it into a guess", async () => {
    const user = userEvent.setup();
    render(<PairGame />);
    await user.click(button(/give me a card/i));
    const original = "I thought 12 were eaten";
    await user.type(screen.getByRole("textbox"), original);
    await user.click(button(/pass the phone/i));
    const before = JSON.stringify(window.sessionStorage);
    await user.click(screen.getByText("Mark one clue (optional)"));
    await user.click(button(/eaten, word 5 of 5/i));
    await user.type(screen.getByRole("textbox"), "   ");
    expect((button(/that.s my question/i) as HTMLButtonElement).disabled).toBe(true);
    for (const c of Object.values(grapes.cards)) {
      expect(page()).not.toContain(c.thought);
      expect(page()).not.toContain(c.pick);
    }
    await user.type(screen.getByRole("textbox"), "What was eaten?");
    await user.click(button(/that.s my question/i));
    expect(screen.queryByText("The word your friend used")).toBeNull();
    await user.click(button(/could be either/i));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("The message fits both");
    expect(screen.getByText("The word your friend used")).toBeTruthy();
    await user.click(button(/read without it/i));
    expect(page()).toContain("I thought 12 were […]");
    expect(JSON.stringify(window.sessionStorage)).toBe(before);
    await user.click(button(/change one sentence/i));
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe(original);
    await user.click(button(/pass the phone/i));
    await user.click(screen.getByText("Mark one clue (optional)"));
    expect(button(/eaten, word 5 of 5/i).getAttribute("aria-pressed")).toBe("false");
    await user.type(screen.getByRole("textbox"), "Which number?");
    await user.click(button(/that.s my question/i));
    await user.click(button(/could be either/i));
    expect(screen.queryByText("The word your friend used")).toBeNull();
  });

  it("never carries the mark onto a new card", async () => {
    const user = userEvent.setup();
    render(<PairGame />);
    await user.click(button(/give me a card/i));
    for (const round of [1, 2]) {
      await user.type(screen.getByRole("textbox"), "I multiplied");
      await user.click(button(/pass the phone/i));
      await user.click(screen.getByText("Mark one clue (optional)"));
      const word = button(/multiplied, word 2 of 2/i);
      expect(word.getAttribute("aria-pressed")).toBe("false");
      if (round === 1) await user.click(word);
      await user.type(screen.getByRole("textbox"), "Which number?");
      await user.click(button(/that.s my question/i));
      await user.click(button(/could be either/i));
      expect(Boolean(screen.queryByText("The word your friend used"))).toBe(round === 1);
      if (round === 1) {
        await user.click(button(/another card/i));
        await user.click(button(/show my card/i));
      }
    }
  });
});

it("sets what the writer expected against what happened", async () => {
  const user = userEvent.setup();
  render(<PairGame />);
  await user.click(screen.getByRole("button", { name: /give me a card/i }));
  await user.type(document.getElementById("game-message")!, "help");
  await user.click(screen.getByRole("radio", { name: /i.m sure/i }));
  await user.click(screen.getByRole("button", { name: /pass the phone/i }));
  await user.type(document.getElementById("game-question")!, "what did you do?");
  await user.click(screen.getByRole("button", { name: /my question/i }));
  await user.click(screen.getByRole("button", { name: /could be either/i }));
  expect(screen.getByText(/easy to feel clear/i)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: /change one sentence/i }));
  expect((screen.getByRole("radio", { name: /i.m sure/i }) as HTMLInputElement).checked).toBe(false);
});

it("opens the friend's side from a link without showing the card or any message", async () => {
  const user = userEvent.setup();
  const number = Array.from({ length: 99 }, (_, i) => 1000 + i).find((n) => dealOf(n).game.id === "grapes")!;
  window.location.hash = `#game=${number}`;
  render(<PairGame />);
  expect(screen.getByText(/their message is in your chat/i)).toBeTruthy();
  expect(screen.queryByText("Mark one clue (optional)")).toBeNull();
  for (const id of ["A", "B"] as const) expect(page()).not.toContain(grapes.cards[id].thought);
  await user.type(screen.getByRole("textbox"), "eaten or left?");
  await user.click(button(/that.s my question/i));
  await user.click(button(/could be either/i));
  expect(button(/copy my question/i)).toBeTruthy();
  expect(screen.queryByText("The word your friend used")).toBeNull();
  await user.click(button(/copy my question/i));
  expect(await navigator.clipboard.readText()).toBe(
    "My question: eaten or left?\n\nYour message fitted both ideas."
  );
});

it("keeps a round through a reload", async () => {
  const user = userEvent.setup();
  render(<PairGame />);
  await user.click(button(/give me a card/i));
  await user.type(screen.getByRole("textbox"), "i got 36");
  const before = page();
  cleanup();
  render(<PairGame />);
  expect(page()).toBe(before);
  expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("i got 36");
  await user.click(button(/stop playing/i));
  expect(button(/give me a card/i)).toBeTruthy();
});

describe("real messages", () => {
  const key = [
    { id: "m1", writer: 1, round: 1 as const, card: "A" as const, method: "U" as const, text: "one", seconds: 9, statesAnswer: false },
    { id: "m2", writer: 1, round: 2 as const, card: "D" as const, method: "P" as const, text: "two", seconds: 9, statesAnswer: false },
  ];
  const replies = [1, 2, 3].flatMap((r) => [{ id: `a${r}`, message: "m1", reader: r, text: "x" }, ...(r < 3 ? [{ id: `b${r}`, message: "m2", reader: r, text: "x" }] : [])]);
  const agreement = { final: { a1: "A", a2: "A", a3: "generic", b1: "D", b2: "D" } as never, open: [], agreed: 5, both: 5 };

  it("are published without writer numbers or timings, and only when fully scored", () =>
    expect(toPublish(key, replies, agreement)).toEqual([{ text: "one", card: "A", method: "U", hits: 2 }]));

  it("count the visitor's own guesses", async () => {
    const user = userEvent.setup();
    render(<ReadReal messages={[{ text: "one", card: "A", method: "U", hits: 2 }, { text: "two", card: "D", method: "P", hits: 0 }]} />);
    expect(page()).not.toMatch(/plain form|volunteer readers asked/);
    await user.click(button(/added a quarter/i));
    expect(page()).toContain("2 of 3 volunteer readers asked about that thought");
    await user.click(button(/next message/i));
    await user.click(button(/can.t tell/i));
    await user.click(button(/see my total/i));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("You worked out 1 of 2");
  });
});
