import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ask } from "@/components/Ask";
import { Solve } from "@/components/study/Solve";
import { movesFor, numbersIn, sayIt } from "@/lib/findIt";
import { jacket } from "@/lib/lesson";
import { mentionsAnswer } from "@/lib/parts";

beforeEach(() => { window.sessionStorage.clear(); window.localStorage.clear(); window.scrollTo = vi.fn() as never; });
afterEach(cleanup);
const button = (n: RegExp) => screen.getByRole("button", { name: n });
const box = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: /what did you try/i });

describe("finding what someone did", () => {
  it("reads the numbers out of a problem, once each", () => {
    expect(numbersIn(jacket.problem)).toEqual(["25%", "$60"]);
    expect(numbersIn("Solve 3x + 2 = 11, then 3 again")).toEqual(["3", "2", "11"]);
    expect(numbersIn("₹1,200.50 and 0.75 of it")).toEqual(["₹1,200.50", "0.75"]);
    expect(numbersIn("Why is the sky blue?")).toEqual([]);
  });

  it("offers moves that fit the numbers picked", () => {
    expect(movesFor(["$60", "25%"])).toContain("took 25% of $60 and added it on");
    expect(movesFor(["25%", "$60"])).toContain("took 25% of $60 and took it away");
    expect(movesFor(["25%"])).toContain("took 25% away from 100%");
    expect(movesFor(["12", "3"])).toEqual(["added 12 and 3", "took 3 away from 12", "multiplied 12 by 3", "divided 12 by 3"]);
  });

  it("says it in plain words, with or without a result", () => {
    expect(sayIt("took 25% of $60 and added it on", "75")).toBe("I took 25% of $60 and added it on. I got 75.");
    expect(sayIt("added 12 and 3", " ")).toBe("I added 12 and 3.");
    expect(sayIt("i drew a line.", "")).toBe("I drew a line.");
  });

  it("never offers the way to the answer, or the answer", () => {
    for (const picks of [["25%"], ["$60"], ["25%", "$60"], ["$60", "25%"]]) for (const m of movesFor(picks)) {
      expect(mentionsAnswer(m, jacket.answer)).toBe(false);
      expect(m).not.toMatch(/0\.75|divided/);
    }
  });
});

describe("in the editor", () => {
  it("turns three taps and a number into a sentence they can change", async () => {
    const user = userEvent.setup();
    render(<Ask />);
    await user.click(screen.getByRole("radio", { name: /customer pays/i }));
    await user.type(box(), "i guessed");
    await user.click(button(/help me find it/i));
    await user.click(button(/^\$60$/));
    await user.click(button(/^25%$/));
    await user.click(button(/took 25% of \$60 and added it on/));
    await user.type(screen.getByLabelText(/what did you get/i), "75");
    await user.click(button(/put it in my message/i));
    expect(box().value).toBe("I took 25% of $60 and added it on. I got 75.");
    expect(screen.queryByLabelText(/what did you get/i)).toBeNull();
    expect(document.querySelector(".out .bubble")!.textContent).toContain("I got 75.");
  });

  it("lets someone say it was honestly a guess", async () => {
    const user = userEvent.setup();
    render(<Ask />);
    await user.click(screen.getByRole("radio", { name: /customer pays/i }));
    await user.click(button(/help me find it/i));
    await user.click(button(/really did just guess/i));
    expect(box().value).toBe("I guessed. I couldn't see what to do first.");
  });

  it("asks something else when there are no numbers", async () => {
    const user = userEvent.setup();
    render(<Ask />);
    await user.click(screen.getByRole("radio", { name: /my own problem/i }));
    await user.type(screen.getByLabelText("The problem"), "Why is the sky blue?");
    await user.click(button(/help me find it/i));
    await user.type(screen.getByLabelText(/what did you do or look at first/i), "looked at the colours of light");
    await user.click(button(/put it in my message/i));
    expect(box().value).toBe("I looked at the colours of light.");
  });

  it("isn't in the version volunteers used", () => {
    window.localStorage.setItem("unasked-attempt", JSON.stringify({ id: "x", agreed: true, answer: "75", first: "a", thought: "b" }));
    render(<Solve />);
    expect(screen.queryByRole("button", { name: /help me find it/i })).toBeNull();
  });
});
