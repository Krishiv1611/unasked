import BothPage from "@/app/try/both/page";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Ask } from "@/components/Ask";
import { EarlyTaps } from "@/components/EarlyTaps";
import { LastTry } from "@/components/LastTry";
import { Opening } from "@/components/Opening";
import { PairGame } from "@/components/PairGame";
import { Solve } from "@/components/study/Solve";
import { EARLY_SCRIPT, replayEarly } from "@/lib/early";

// The page is drawn before its code arrives. These tests act in that gap, then let the code arrive.
let root: Root | null = null;
const box = () => document.getElementById("app")!;
const button = (name: RegExp) => [...document.querySelectorAll("button")].find((b) => name.test(b.textContent ?? ""))!;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.location.hash = "";
  window.scrollTo = vi.fn() as never;
  window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as never;
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

async function open(page: React.ReactNode, early: () => void) {
  const app = <><div>{page}</div><EarlyTaps /></>;
  document.body.innerHTML = `<div id="app">${renderToString(app)}</div>`;
  window.eval(EARLY_SCRIPT);
  early();
  await act(async () => { root = hydrateRoot(box(), app); await new Promise((r) => setTimeout(r, 30)); });
  await act(async () => { await new Promise((r) => setTimeout(r, 30)); }); // The replay waits for any tap in progress.
}
function type(el: HTMLTextAreaElement, text: string) {
  el.value = text;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

it("keeps an early tap on the game's first button", async () => {
  await open(<PairGame />, () => button(/give me a card/i).click());
  expect(document.getElementById("game-message")).not.toBeNull();
});

it("counts several impatient taps on one button once", async () => {
  await open(<Opening />, () => { const b = button(/show all the steps/i); b.click(); b.click(); });
  expect(button(/show all the steps/i)).toBeUndefined();
});

it("keeps an early subject choice", async () => {
  await open(<Opening />, () => button(/^Coding$/).click());
  expect(button(/^Coding$/).getAttribute("aria-pressed")).toBe("true");
});

it("keeps an early choice of your own problem", async () => {
  await open(<Ask />, () => document.querySelectorAll<HTMLInputElement>("input[name=mode]")[1]!.click());
  expect(document.querySelectorAll<HTMLInputElement>("input[name=mode]")[1]!.checked).toBe(true);
  expect(document.body.textContent).toContain("The steps you were given");
});

it("keeps an early choice that already looks chosen but that React never heard about", async () => {
  await open(<Ask />, () => {});
  const own = document.querySelectorAll<HTMLInputElement>("input[name=mode]")[1]!;
  // The same state a late tap leaves behind: chosen on screen, old choice inside.
  own.checked = true;
  window.__early = [{ el: own, kind: "tick", value: "1" }];
  await act(async () => replayEarly());
  expect(document.body.textContent).toContain("The steps you were given");
});

it("keeps early typing, and the page knows about it", async () => {
  await open(<LastTry />, () => type(document.querySelector("textarea")!, "I took 20% of the full bag. Is that the wrong weight?"));
  expect(document.querySelector("textarea")!.value).toContain("wrong weight?");
  expect(button(/pass to a friend/i).disabled).toBe(false);
});

it("never puts early typing over a saved draft", async () => {
  window.sessionStorage.setItem("unasked-alone", JSON.stringify("My long saved draft"));
  await open(<LastTry />, () => type(document.querySelector("textarea")!, "x"));
  expect(document.querySelector("textarea")!.value).toBe("My long saved draft");
});

it("keeps text that React emptied while getting ready", async () => {
  await open(<LastTry />, () => { const b = document.querySelector("textarea")!; type(b, "I took 20%"); b.value = ""; });
  expect(document.querySelector("textarea")!.value).toBe("I took 20%");
});

it("draws no study controls before the study is ready, so no answer can be lost", () => {
  expect(renderToString(<Solve />)).not.toMatch(/<(button|input|textarea)/);
});

it("says it's still loading only while the page isn't ready", async () => {
  vi.useFakeTimers();
  window.eval(EARLY_SCRIPT);
  vi.advanceTimersByTime(8100);
  expect(document.documentElement.hasAttribute("data-waiting")).toBe(true);
  vi.useRealTimers();
  replayEarly();
  expect(document.documentElement.hasAttribute("data-waiting")).toBe(false);
});

it("leaves taps alone once the page is ready", async () => {
  await open(<Opening />, () => {});
  await act(async () => { button(/^Physics$/).click(); await new Promise((r) => setTimeout(r, 30)); });
  expect(button(/^Physics$/).getAttribute("aria-pressed")).toBe("true");
  expect(window.__early).toBeUndefined();
});

it("keeps the first question while the phone is still loading", async () => {
  await open(<BothPage />, () => button(/calculation/i).click());
  expect(button(/calculation/i).getAttribute("aria-pressed")).toBe("true");
  expect(document.body.textContent?.match(/4 × 4 = 16/g)).toHaveLength(2);
});
