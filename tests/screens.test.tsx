import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ask } from "@/components/Ask";
import { LastTry } from "@/components/LastTry";
import { Opening } from "@/components/Opening";
import About from "@/app/about/page";
import attempts from "@/data/attempts.json";
import saved from "@/data/results.json";
import { bag, leadPair, sharedMessage } from "@/lib/lesson";

beforeEach(() => {
  window.sessionStorage.clear();
  window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as never;
  Element.prototype.scrollIntoView = vi.fn();
  window.scrollTo = vi.fn() as never;
});
afterEach(cleanup);

const bubble = () => document.querySelector(".bubble")!.textContent!;
const button = (name: RegExp) => screen.getByRole("button", { name });

it("publishes only what real people did", () => {
  render(<About />);
  expect(Object.keys(saved)).toEqual(["pilot"]);
  expect(document.body.textContent).not.toMatch(/synthetic|rehears|simulat|mock/i);
  if (!saved.pilot) {
    expect(screen.getByText(/haven.t run it/i)).toBeTruthy();
    expect(document.querySelectorAll(".results")).toHaveLength(attempts ? 1 : 0); // Only the Real Attempt Test, if it has results.
    expect(screen.queryByText(/it was a tie|plain form did better/i)).toBeNull();
  }
});

describe("opening", () => {
  it.each([["the first reply", /when you added a quarter back/i], ["the second reply", /75% of what/i], ["can't tell", /can.t tell yet/i]])(
    "after %s, shows that two students sent the same message", async (_n, choice) => {
      const user = userEvent.setup();
      render(<Opening />);
      expect(bubble()).toBe(sharedMessage);
      await user.click(button(choice));
      expect(screen.getByRole("heading", { level: 2 }).textContent).toMatch(/Two students sent you exactly that/);
      for (const e of leadPair) expect(screen.getByText(e.working)).toBeTruthy();
    });

  it("flips the useful reply when, and only when, the sentence is swapped", async () => {
    const user = userEvent.setup();
    render(<Opening />);
    await user.click(button(/can.t tell yet/i));
    await user.click(button(/missing sentence/i));
    const states = () => [...document.querySelectorAll<HTMLElement>("button.reply")].map((r) => r.dataset.state);
    expect(states()).toEqual([undefined, undefined]);

    await user.click(button(/75% of what/i));
    expect(states()).toEqual(["helps", "not"]);
    expect(bubble()).toBe(`${sharedMessage} ${leadPair[0].texted}`);

    await user.click(button(/swap that one sentence/i));
    expect(states()).toEqual(["not", "helps"]);
    expect(bubble()).toBe(`${sharedMessage} ${leadPair[1].texted}`);

    await user.click(button(/swap it back/i));
    expect(states()).toEqual(["helps", "not"]);
    expect(screen.getByRole("link", { name: /one who.s stuck/i }).getAttribute("href")).toBe("/ask");
  });
});

describe("ask", () => {
  it("keeps each message and manual edit when switching between problems", async () => {
    const user = userEvent.setup();
    render(<Ask />);
    await user.click(screen.getByRole("radio", { name: /customer pays/i }));
    const thought = () => screen.getByRole("textbox", { name: /what did you try/i }) as HTMLTextAreaElement;
    await user.type(thought(), "I added 15");
    await user.click(button(/edit the words/i));
    await user.type(screen.getByLabelText("Your question"), " Just a clue.");
    await user.click(screen.getByLabelText("My own problem"));
    expect(bubble()).not.toContain("15");
    await user.type(thought(), "I looked at the graph");
    await user.click(button(/don.t know how to say it/i));
    expect(thought().value).toBe("I looked at the graph");
    await user.click(screen.getByLabelText("The jacket problem"));
    expect((screen.getByLabelText("Your question") as HTMLTextAreaElement).value).toContain("Just a clue.");
    await user.click(screen.getByLabelText("My own problem"));
    expect(thought().value).toBe("I looked at the graph");
  });

  it("can be finished with the keyboard alone", async () => {
    const user = userEvent.setup();
    render(<Ask />);
    const steps = within(screen.getByRole("group", { name: /where does it stop/i })).getAllByRole("radio");
    steps[0]!.focus();
    await user.keyboard("{ArrowDown}");
    await user.tab();
    await user.keyboard("i halved it");
    await user.tab();
    await user.keyboard("why is that wrong?");
    expect(bubble()).toContain("i halved it. why is that wrong?");
    expect((button(/copy my question/i) as HTMLButtonElement).disabled).toBe(false);
  });

  it("clears our words, not theirs, on 'None of these'", async () => {
    const user = userEvent.setup();
    render(<Ask />);
    await user.click(screen.getByRole("radio", { name: /customer pays/i }));
    await user.click(button(/show 5 examples/i));
    await user.click(button(/I thought 25% off just means/i));
    const want = screen.getByLabelText(/what do you want to know/i) as HTMLTextAreaElement;
    await user.clear(want);
    await user.type(want, "mine?");
    await user.click(button(/none of these/i));
    const thought = screen.getByRole("textbox", { name: /what did you try/i }) as HTMLTextAreaElement;
    expect(thought.value).toBe("");
    expect(document.activeElement).toBe(thought);
    expect(want.value).toBe("mine?");
  });

  it("warns when an example came from another step, or the problem is missing", async () => {
    const user = userEvent.setup();
    render(<Ask />);
    await user.click(screen.getByRole("radio", { name: /customer pays/i }));
    await user.click(button(/show 5 examples/i));
    await user.click(button(/I thought 25% off just means/i));
    expect(screen.queryByText(/different step/i)).toBeNull();
    await user.click(screen.getByRole("radio", { name: /60 ÷ 0.75/i }));
    expect(screen.getByText(/different step/i)).toBeTruthy();

    await user.click(screen.getByRole("radio", { name: /my own problem/i }));
    await user.click(button(/don.t know how to say it/i));
    expect(screen.getByText(/can.t see the problem yet/i)).toBeTruthy();
    await user.type(screen.getByLabelText("The problem"), "Find x");
    expect(screen.queryByText(/can.t see the problem yet/i)).toBeNull();
  });

  it("still gives a full message to someone who isn't sure of anything", async () => {
    const user = userEvent.setup();
    render(<Ask />);
    await user.click(screen.getByRole("radio", { name: /not sure where/i }));
    await user.click(button(/don.t know how to say it/i));
    expect(document.querySelectorAll('.check li[data-found="true"]')).toHaveLength(3);
  });
});

describe("last try", () => {
  it("hides the attempted calculation until a friend writes a reply and lets the writer revise", async () => {
    const user = userEvent.setup();
    render(<LastTry />);
    const message = "I got 480. Can I get a hint?";
    await user.type(screen.getByRole("textbox"), message);
    await user.click(button(/pass to a friend/i));
    expect(screen.queryByText(bag.attempt)).toBeNull();
    expect(screen.getByText(message)).toBeTruthy();
    expect(screen.getByText(bag.problem)).toBeTruthy();
    expect((button(/reveal/i) as HTMLButtonElement).disabled).toBe(true);
    const reply = "Which weight did you take 20% of?";
    await user.type(screen.getByRole("textbox"), reply);
    await user.click(button(/reveal/i));
    expect(screen.getByText(bag.attempt)).toBeTruthy();
    expect(screen.getByText(reply)).toBeTruthy();
    await user.click(button(/revise/i));
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe(message);
    expect(screen.queryByText(reply)).toBeNull();
  });

  it("checks what was submitted, not what is being typed", async () => {
    const user = userEvent.setup();
    render(<LastTry />);
    const box = screen.getByRole("textbox");
    await user.type(box, "help"); // on its own this isn't asking for anything in particular
    await user.click(button(/check my question/i));
    expect(document.querySelectorAll('[data-found="false"]')).toHaveLength(3);
    await user.clear(box);
    await user.type(box, "i took 20% of 600 off. i dont get why thats wrong. what is the 20% of?");
    expect(document.querySelectorAll('[data-found="false"]')).toHaveLength(3);
    await user.click(button(/check my question/i));
    expect(document.querySelectorAll('[data-found="false"]')).toHaveLength(0);
  });
});
