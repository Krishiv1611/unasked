import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ask } from "@/components/Ask";
import { emptyDraft, isDraft } from "@/lib/draft";
import { examples } from "@/lib/lesson";
import { canCheck, checkParts } from "@/lib/parts";
import { sees, tricks } from "@/components/FoolIt";
import { WordCheck } from "@/components/WordCheck";
import { fresh, labelled } from "./word-check-set";
import { cards, statesAnswer } from "@/lib/study/cards";

beforeEach(() => {
  window.sessionStorage.clear();
  window.scrollTo = vi.fn() as never;
});
afterEach(cleanup);

/** place, attempt, request. "~" means it says they tried, but not what. */
const read = (t: string) =>
  checkParts(t)
    .map((p) => (p.vague ? "~" : p.found ? "+" : "-"))
    .join("");

describe("texts people really send", () => {
  it.each([
    ["i dont understand why you divide", "+-+"],
    ["why do we divide by 0.75 and not times", "--+"],
    ["I divide by 4 and add. why wrong", "-++"],
    ["we did 60*1.25 but its wrong pls help", "-++"],
    ["My answer was 75 because I added 15", "-+-"],
    ["adding 15 gave me 75, is that right?", "-++"],
    ["stuck on the part with 0.75x", "+--"],
    ["i was adding a quarter", "-+-"],
    ["Ive multiplied by 0.75", "-+-"],
    ["u add 25% back right?", "-++"],
    ["I tried it and it was horrible", "-~-"],
    ["how do i divide it", "--+"],
    ["what do we multiply by", "--+"],
    ["can you explain pls", "--+"],
    ["I haven't tried it yet", "---"],
    ["I never even started", "---"],
    ["I tried googling it", "-~-"],
    ["i havent really tried", "---"],
    ["I read the question", "---"],
    ["I want to know what you did", "---"],
    ["I understand step 2", "---"],
    ["I understand step 2 but not step 3", "+--"],
    ["i read 25% as $25", "-+-"],
    ["what you did was fine but i added 15", "-+-"],
  ])("%s", (text, expected) => expect(read(text)).toBe(expected));

  it("admits it can't know that a banana isn't maths", () => expect(read("I tried banana")).toBe("-+-"));
});

describe("the attempt is asked about, never judged", () => {
  it.each([...labelled, ...fresh].filter(([, did]) => did))("no cross for a real attempt: %s", (text) => {
    render(<WordCheck parts={checkParts(text)} />);
    const row = document.querySelectorAll<HTMLElement>(".check li")[1]!;
    expect(row.textContent).toMatch(/\?/);
    expect(row.textContent).not.toMatch(/[✓○]|we can.t see/i);
  });

  it("doesn't call not knowing an attempt", () => {
    render(<WordCheck parts={checkParts("I can't tell which step loses me. I don't have my own idea about it yet. Could you help?")} />);
    expect(document.querySelectorAll(".check li[data-unsure]")).toHaveLength(2);
    expect(document.querySelector(".check")!.textContent!.match(/✓/g)).toHaveLength(1);
  });

  it("doesn't take a quoted step for something the student did", () => {
    expect(read("Step 1 already loses me: “We divide both sides by 2.”\nwhy?")).toBe("+-+");
  });
});

it.each(tricks.map((t) => [t.text, t.sees] as const))("the page is honest about what beats the check: %s", (text, expected) => expect(sees(text)).toBe(expected));

describe("other languages", () => {
  it.each([
    "bhai step 2 samajh nahi aaya, maine 25% wapas add kiya",
    "no entiendo el paso 2, sumé 25%",
    "मुझे स्टेप 2 समझ नहीं आया",
    "je ne comprends pas pourquoi on divise ici",
    "ich verstehe nicht warum man hier teilt",
  ])("isn't judged: %s", (t) => expect(canCheck(t)).toBe(false));

  it.each([
    "i timesed 60 by 0.75",
    "i put a quarter of the $60 back on. why doesnt that undo the sale?",
    "0.75x = 60",
    "help",
    "im stuk on step 2 can u help me plz",
    "I took 20% of 600 away. Why didn’t that undo the extra weight?",
    ...examples.flatMap((e) => [e.thought, e.ask, e.texted]),
    "I printed variable total inside the python loop and checked index",
    "Gravity cancels upward force when vertical velocity reaches zero",
    "Δv = 0 at the top",
  ])("is checked: %s", (t) => expect(canCheck(t)).toBe(true));
});

describe("on the page", () => {
  const box = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: /what did you try/i });
  async function start() {
    const user = userEvent.setup();
    render(<Ask />);
    await user.click(screen.getByRole("radio", { name: /customer pays/i }));
    return user;
  }

  it("never says a filled box is missing", async () => {
    const user = await start();
    await user.type(box(), "banana split");
    await user.type(screen.getByLabelText(/what do you want to know/i), "the next bit");
    expect(document.querySelectorAll('.check li[data-found="false"]')).toHaveLength(0);
  });

  it("still asks what, when the box is vague", async () => {
    const user = await start();
    for (const t of ["stuff", "idk", "none", "no idea", "-"]) {
      await user.clear(box());
      await user.type(box(), t);
      expect(document.querySelectorAll(".check li[data-vague]"), t).toHaveLength(1);
    }
  });

  it("fills the strip only when a box says something", async () => {
    const user = await start();
    const filled = () => [...document.querySelectorAll(".strip li[data-filled]")].map((l) => l.firstChild!.textContent);
    expect(filled()).toEqual(["Where"]);
    await user.type(box(), "i tried everything");
    expect(filled()).toEqual(["Where"]);
    await user.clear(box());
    await user.type(box(), "i took 15 off");
    await user.type(screen.getByLabelText(/what do you want to know/i), "why?");
    expect(filled()).toEqual(["Where", "What you tried", "What you want"]);
  });

  it("shows no crosses for another language", async () => {
    const user = await start();
    await user.type(box(), "maine 25% wapas add kiya tha bhai");
    expect(screen.getByText(/we can’t check this wording/i)).toBeTruthy();
    expect(document.querySelector(".check li")).toBeNull();
  });

  it("keeps the draft through a reload, and clears it when asked", async () => {
    const user = await start();
    await user.type(box(), "i added 15");
    cleanup();
    render(<Ask />);
    expect(box().value).toBe("i added 15");
    await user.click(screen.getByRole("button", { name: /clear it now/i }));
    expect(box().value).toBe("");
    cleanup();
    render(<Ask />);
    expect(box().value).toBe("");
  });

  it("ignores a damaged draft", () => {
    const wrongStep = JSON.stringify({ draft: { ...emptyDraft, place: 99 }, previous: null });
    for (const bad of ["{", "null", "7", '{"draft":{"mode":"jacket"}}', wrongStep]) {
      window.sessionStorage.setItem("unasked-ask", bad);
      render(<Ask />);
      expect(box().value).toBe("");
      cleanup();
    }
    expect(isDraft(emptyDraft)).toBe(true);
  });
});

it("flags every way of stating a study card's answer, but not the lesson's 75%", () => {
  const words: Record<string, string> = { "75": "seventy-five", "45": "forty five", "240": "two hundred and forty" };
  for (const c of cards) {
    for (const t of [`i got ${c.answer}`, `$${c.answer}.00`, `it was ${c.answer}.`, `i got ${words[c.answer]}`]) {
      expect(statesAnswer(t, c.id), `${c.id}: ${t}`).toBe(true);
    }
  }
  for (const t of ["75% of it", "75 percent", "seventy five percent", "0.75x", "175", "75.5"]) expect(statesAnswer(t, "A"), t).toBe(false);
});

it("says where every example comes from", () => {
  expect(examples.filter((e) => e.source)).toHaveLength(4);
  expect(examples.find((e) => e.id === "percent-as-dollars")!.source).toBeNull();
});
