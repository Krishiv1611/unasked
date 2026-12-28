import BothPage from "@/app/try/both/page";
import axe from "axe-core";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import About from "@/app/about/page";
import Pairs from "@/app/pairs/page";
import { Ask } from "@/components/Ask";
import { HelperView } from "@/components/HelperView";
import { LastTry } from "@/components/LastTry";
import { Opening } from "@/components/Opening";
import { PairGame } from "@/components/PairGame";
import { AttemptDesk } from "@/components/study/AttemptDesk";
import { Solve } from "@/components/study/Solve";
import { Write } from "@/components/study/Write";

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.location.hash = "";
  window.scrollTo = vi.fn() as never;
  window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as never;
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

/** Colour contrast needs a real browser, so it is checked separately. */
async function faults() {
  const { violations } = await axe.run(document.body, { rules: { "color-contrast": { enabled: false }, region: { enabled: false } } });
  return violations.map((v) => `${v.id}: ${v.nodes[0]!.html.slice(0, 90)}`);
}

it.each([
  ["opening", <Opening key="1" />], ["ask", <Ask key="2" />], ["game", <PairGame key="3" />], ["alone", <LastTry key="4" />], ["about", <About key="5" />],
  ["pairs", <Pairs key="6" />], ["helper", <HelperView key="7" />], ["solve", <Solve key="8" />], ["attempt desk", <AttemptDesk key="9" />], ["write", <Write key="10" />],
])("%s has no access faults and one main heading", async (_name, page) => {
  render(<main>{page}</main>);
  expect(await faults()).toEqual([]);
  expect(document.querySelectorAll("h1")).toHaveLength(1);
});

it("the opening keeps a main heading at every stage", async () => {
  const user = userEvent.setup();
  render(<main><Opening /></main>);
  for (const name of [/can.t tell yet/i, /missing sentence/i, /when you added a quarter back/i, /swap that one/i]) {
    await user.click(screen.getByRole("button", { name }));
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(await faults()).toEqual([]);
  }
});

it("keeps one heading and accessible controls through the experiment", async () => {
  const user = userEvent.setup();
  render(<main><BothPage /></main>);
  for (const name of [null, /calculation/i, /what did you count/i, /^5 m$/, /would fencing/i, /start again/i]) {
    if (name) await user.click(screen.getByRole("button", { name }));
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(await faults()).toEqual([]);
  }
});

it("checks the expanded picker and readback with axe and keyboard activation", async () => {
  const user = userEvent.setup();
  render(<main><PairGame /></main>);
  const press = async (name: RegExp) => {
    screen.getByRole("button", { name }).focus();
    await user.keyboard("{Enter}");
  };
  await press(/give me a card/i);
  await user.type(screen.getByRole("textbox"), "12 were eaten");
  await press(/pass the phone/i);
  await user.click(screen.getByText("Mark one clue (optional)"));
  await press(/eaten, word 3 of 3/i);
  expect(await faults()).toEqual([]);
  await user.type(screen.getByRole("textbox"), "What did 12 mean?");
  await press(/that.s my question/i);
  await press(/could be either/i);
  await press(/read without it/i);
  expect(await faults()).toEqual([]);
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
});
