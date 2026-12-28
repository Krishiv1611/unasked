import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AttemptTable } from "@/components/AttemptTable";
import { AttemptDesk } from "@/components/study/AttemptDesk";
import { CheckAttempts } from "@/components/study/CheckAttempts";
import { Solve } from "@/components/study/Solve";
import attempts from "@/data/attempts.json";
import { analyseAttempts, attemptVerdict, buildAttemptPack, isRight, passesBar, readAnswer, settleAttempts, uniqueAttempts, type AttemptCode, type AttemptCoderCode, type Judgement } from "@/lib/study/attempt";
import { decode, decodeAll, encode } from "@/lib/study/codes";

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.scrollTo = vi.fn() as never;
});
afterEach(cleanup);

// Invented people, for these tests only.
const person = (i: number, more: Partial<AttemptCode> = {}): AttemptCode => ({
  kind: "attempt", id: `p${i}`, answer: "75", right: false, first: `first ${i}`, thought: `thought ${i}`, second: `second ${i}`, send: "second", why: "", ...more,
});
const people = (n: number) => Array.from({ length: n }, (_, i) => person(i));

/** Runs both coders. `judge` sees which message it is, as only a test can. */
function run(list: AttemptCode[], judge: (which: "first" | "second", person: string) => Judgement, second = judge, settled = {}) {
  const { pack, key } = buildAttemptPack(list);
  const coder = (n: number, f: typeof judge): AttemptCoderCode => ({ kind: "attempt-coder", pack: pack.pack, coder: n, judgements: Object.fromEntries(key.map((k) => [k.id, f(k.which, k.person)])) });
  const agreement = settleAttempts(key.map((k) => k.id), [coder(1, judge), coder(2, second)], settled);
  return { pack, key, agreement, results: analyseAttempts(list, key, agreement, "test day") };
}
const T: Judgement = { code: "T", match: "yes" };
const V: Judgement = { code: "V", match: "no" };

describe("answers", () => {
  it.each([["80", true], ["$80", true], ["80.00", true], [" 80 dollars", true], ["75", false], ["$75.00", false], ["", false], ["1,080", false], ["Rs.80", true], ["Ans.80", true], ["८०", true], ["Rs.75", false], ["80%", false], ["-80", false]])("%s", (t, ok) => expect(isRight(t)).toBe(ok));
  it("treats the same number written differently as one answer, and working as none", () => {
    expect([readAnswer("$75"), readAnswer("75.00"), readAnswer("i think 75")]).toEqual([75, 75, 75]);
    expect([readAnswer("60 + 15 = 75"), readAnswer("dunno"), readAnswer("")]).toEqual([null, null, null]);
  });
});

describe("what coders see", () => {
  it("mixes both messages of everyone, with nothing to say which came first", () => {
    const { pack, key } = run(people(6), () => V);
    expect(pack.items).toHaveLength(12);
    for (const i of pack.items) expect(Object.keys(i).sort()).toEqual(["id", "text", "thought"]);
    const firsts = key.map((k) => k.which === "first");
    expect(firsts.slice(0, 6).every(Boolean)).toBe(false);
    expect(firsts.filter(Boolean)).toHaveLength(6);
  });

  it("leaves out people who were right or didn't finish, without losing them from the count", () => {
    const list = [...people(5), person(8, { right: true, answer: "80", first: "", second: "" }), person(9, { second: "" })];
    const { pack, results } = run(list, () => V);
    expect(pack.items).toHaveLength(10);
    expect(results).toMatchObject({ people: 7, right: 1 });
  });

  it("doesn't change links when codes are pasted in a different order", () => {
    const list = people(6);
    expect(buildAttemptPack([...list].reverse()).pack).toEqual(buildAttemptPack(list).pack);
  });
});

describe("counting", () => {
  it("counts first and second messages separately", () => {
    const { results } = run(people(6), (which, p) => (which === "second" || p === "p0" ? T : V));
    expect(results.messages).toMatchObject({ people: 6, triedFirst: 1, triedSecond: 6, matchFirst: 1, matchSecond: 6, send: { first: 0, second: 6, neither: 0 }, sameCode: 12, coded: 12 });
    expect(results.wrong).toEqual([{ answer: "75", people: 6 }]);
  });

  it("counts an unsettled difference against the message, and accepts a settled one", () => {
    const a = run(people(5), () => T, () => V);
    expect(a.agreement.differ).toHaveLength(10);
    expect(a.results.messages).toMatchObject({ triedFirst: 0, triedSecond: 0, matchSecond: 0 });
    const all = Object.fromEntries(a.key.map((k) => [k.id, { T: true, match: true }]));
    expect(run(people(5), () => T, () => V, all).results.messages).toMatchObject({ triedFirst: 5, matchSecond: 5 });
  });

  it("only 'yes' counts as a match", () => expect(run(people(5), () => ({ code: "T", match: "partly" })).results.messages).toMatchObject({ triedSecond: 5, matchSecond: 0 }));

  it("compares nothing with fewer than five, or before both coders finish", () => {
    const four = run(people(4), () => T).results;
    expect(four.messages).toBeNull();
    expect(attemptVerdict(four)[0]).toMatch(/compare nothing/);
    const { key } = buildAttemptPack(people(6));
    expect(analyseAttempts(people(6), key, settleAttempts(key.map((k) => k.id), [], {}), "x").messages).toBeNull();
  });

  it("says so plainly when it goes against us", () => {
    const say = (f: Parameters<typeof run>[1]) => attemptVerdict(run(people(6), f).results).join(" ");
    expect(say(() => T)).toMatch(/smaller here than we thought.*made no difference/);
    expect(say((w) => (w === "first" ? T : V))).toMatch(/first messages did better/);
    expect(say((w) => (w === "second" ? T : V))).not.toMatch(/smaller|no difference|did better/);
  });

  it("calls a gain only when it passes the bar set in advance", () => {
    const bar: [number, number, boolean][] = [[4, 0, false], [5, 0, true], [6, 1, false], [7, 1, true], [8, 2, false], [9, 2, true], [0, 0, false], [0, 6, false]];
    for (const [g, l, ok] of bar) expect(passesBar(g, l), `${g} to ${l}`).toBe(ok);
    const say = (winners: number) => attemptVerdict(run(people(8), (w, p) => (w === "second" && Number(p.slice(1)) < winners ? T : V)).results).join(" ");
    expect(say(3)).toMatch(/3 people became clearer and 0 became less clear.*too close to call/);
    expect(say(5)).toMatch(/passes the bar/);
  });

  it("uses one code per person", () => {
    const { kept, problems } = uniqueAttempts([person(1), person(1), person(1, { first: "changed" }), person(2)]);
    expect(kept).toHaveLength(2);
    expect(problems).toHaveLength(1);
    expect(kept[0]!.first).toBe("first 1");
  });
});

it("sends every kind of code through a chat", async () => {
  const chat = `Asha: ${await encode(person(1))}\nBen: ${await encode(person(2))} thanks`;
  expect((await decodeAll(chat, "attempt")).codes).toHaveLength(2);
  const { pack } = buildAttemptPack(people(30));
  const code = await encode(pack);
  expect(await decode(code, "attempt-pack")).toEqual(pack);
  expect(await decode(code, "attempt")).toBeNull();
});

it("publishes counts only", () => {
  const text = JSON.stringify(run(people(6), () => T).results);
  expect(text).not.toMatch(/first \d|thought \d|second \d|p\d/);
  if (attempts !== null) expect(JSON.stringify(attempts)).not.toMatch(/thought|why/);
  expect(render(<AttemptTable results={run(people(6), () => T).results} />).container.textContent).toMatch(/partly built in/);
});

it("notices a code that lost its beginning after a good one, and refuses one with parts missing", async () => {
  const [a, b] = [await encode(person(1)), await encode(person(2, { first: "a longer message ".repeat(12) }))];
  expect(await decodeAll(`${a}\n${b.slice(24)}`, "attempt")).toMatchObject({ codes: [{ id: "p1" }], unreadable: 1 });
  expect(await decodeAll(`${a} thanks!\n${b}`, "attempt")).toMatchObject({ codes: [{ id: "p1" }, { id: "p2" }], unreadable: 0 });
  expect(await decodeAll(await encode({ kind: "attempt", id: "x" } as AttemptCode), "attempt")).toMatchObject({ codes: [], unreadable: 1 });
});

it("says how many differences were never settled", () => {
  const { results } = run(people(5), () => T, () => V);
  expect(results.messages!.unsettled).toBe(10);
  expect(render(<AttemptTable results={results} />).container.textContent).toMatch(/couldn’t settle 10, which count as no/);
});

describe("the desk", () => {
  const box = (n: RegExp) => screen.getByLabelText<HTMLTextAreaElement>(n);

  it("puts every pasted code on its own line, wherever the cursor is", async () => {
    const user = userEvent.setup();
    render(<AttemptDesk />);
    for (const p of people(4)) {
      const el = box(/paste them all here/i);
      el.focus();
      el.setSelectionRange(Math.floor(el.value.length / 2), Math.floor(el.value.length / 2));
      await user.paste(await encode(p));
    }
    expect(await screen.findByText(/^4 people/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/can’t be read/);
  });

  it("warns when a withdrawal can't be read, and when a phone was used before", async () => {
    const user = userEvent.setup();
    const codes = await Promise.all([person(1), person(2, { earlier: 1 })].map(encode));
    render(<AttemptDesk />);
    box(/paste them all here/i).focus();
    await user.paste(codes.join("\n"));
    expect(await screen.findByText(/1 came from a phone someone had already answered on/)).toBeTruthy();
    box(/takes their answers back/i).focus();
    await user.paste(codes[0]!.slice(0, -30));
    expect(await screen.findByText(/nobody was taken out/i)).toBeTruthy();
    expect(screen.getByText(/^2 people/)).toBeTruthy();
  });

  it("keeps the coders' work when someone withdraws after the links go out", async () => {
    const user = userEvent.setup();
    const list = people(6);
    const { pack, key } = buildAttemptPack(list);
    const coder = (n: number): AttemptCoderCode => ({ kind: "attempt-coder", pack: pack.pack, coder: n, judgements: Object.fromEntries(key.map((k) => [k.id, T])) });
    window.localStorage.setItem("unasked-attempt-desk", JSON.stringify((await Promise.all(list.map(encode))).join("\n")));
    window.localStorage.setItem("unasked-attempt-desk-coders", JSON.stringify((await Promise.all([1, 2].map((n) => encode(coder(n))))).join("\n")));
    render(<AttemptDesk />);
    await screen.findByText(/^6 people\. 0 got it right\. 6 wrote both/);
    await user.click(screen.getByRole("button", { name: /close collection/i }));
    expect(await screen.findByText(/2 of 2 coders in/)).toBeTruthy();
    screen.getByLabelText(/takes their answers back/i).focus();
    await user.paste(await encode(list[2]!));
    expect(await screen.findByText(/^5 people\. 0 got it right\. 5 wrote both/)).toBeTruthy();
    expect(screen.getByText(/2 of 2 coders in/)).toBeTruthy();
    expect(document.body.textContent).toContain("5 of 5 said what they had tried");
  });
});

it("never lets a coder change a code after seeing the writer's account", async () => {
  const user = userEvent.setup();
  window.location.hash = `#c=1&pack=${await encode(buildAttemptPack(people(5)).pack)}`;
  render(<CheckAttempts />);
  await user.click(await screen.findByRole("checkbox"));
  await user.click(screen.getByRole("button", { name: /^start$/i }));
  expect(document.body.textContent).not.toMatch(/thought \d/);
  // For a moment the buttons are off, so a double tap on Start can't sort a message unread.
  expect(screen.getByRole<HTMLButtonElement>("button", { name: /only says they need help/i }).disabled).toBe(true);
  await waitFor(() => expect(screen.getByRole<HTMLButtonElement>("button", { name: /only says they need help/i }).disabled).toBe(false));
  await user.click(screen.getByRole("button", { name: /only says they need help/i }));
  expect(document.body.textContent).toMatch(/thought \d/);
  cleanup();
  render(<CheckAttempts />);
  await screen.findByText(/you chose/i);
  expect(screen.queryByRole("button", { name: /only says they need help/i })).toBeNull();
  window.location.hash = "";
});

describe("taking part", () => {
  const button = (n: RegExp) => screen.getByRole("button", { name: n });
  async function begin() {
    const user = userEvent.setup();
    render(<Solve />);
    await user.click(screen.getByRole("checkbox"));
    await user.click(button(/^start$/i));
    return user;
  }

  it("asks before moving on without an answer", async () => {
    const user = await begin();
    await user.click(button(/i don.t know/i));
    expect(screen.getByLabelText(/your answer/i)).toBeTruthy();
    await user.click(button(/yes, move on/i));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/that.s fine/i);
  });

  it("starts clean for the next person on the same phone", async () => {
    const user = await begin();
    await user.type(screen.getByLabelText(/your answer/i), "75");
    await user.click(button(/that.s my answer/i));
    await user.type(screen.getByRole("textbox"), "half a message");
    const firstId = JSON.parse(window.localStorage.getItem("unasked-attempt")!).id;
    cleanup();
    render(<Solve />);
    expect((screen.getByRole("textbox") as HTMLTextAreaElement).value).toBe("half a message");
    await user.click(button(/someone else/i));
    await user.click(button(/remove them/i));
    await user.click(screen.getByRole("checkbox"));
    await user.click(button(/^start$/i));
    expect((screen.getByLabelText(/your answer/i) as HTMLInputElement).value).toBe("");
    expect(JSON.parse(window.localStorage.getItem("unasked-attempt")!).id).not.toBe(firstId);
  });

  it("remembers that someone already answered on this phone", async () => {
    const user = await begin();
    await user.type(screen.getByLabelText(/your answer/i), "75");
    await user.click(button(/that.s my answer/i));
    await user.click(button(/someone else/i));
    await user.click(button(/remove them/i));
    await user.click(screen.getByRole("checkbox"));
    await user.click(button(/^start$/i));
    await user.type(screen.getByLabelText(/your answer/i), "80");
    await user.click(button(/that.s my answer/i));
    const code = await screen.findByLabelText<HTMLTextAreaElement>(/your answers as a code/i);
    expect(await decode(code.value, "attempt")).toMatchObject({ right: true, earlier: 1 });
  });

  it("lets someone who gets it right finish, but asks for their code", async () => {
    const user = await begin();
    await user.type(screen.getByLabelText(/your answer/i), "80");
    await user.click(button(/that.s my answer/i));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/send us your code/i);
  });

  it("asks for a message before showing any steps or hinting what it should say", async () => {
    const user = await begin();
    await user.type(screen.getByLabelText(/your answer/i), "75");
    await user.click(button(/that.s my answer/i));
    const page = document.body.textContent!;
    expect(page).not.toMatch(/0\.75|customer pays|what you tried|\$80|step 2|can.t see|your work/i);
    await user.type(screen.getByRole("textbox"), "help me with this");
    await user.click(button(/what i.d send/i));
    await user.type(screen.getByRole("textbox"), "i added 15 to 60");
    await user.click(button(/next/i));
    await user.click(screen.getByRole("radio", { name: /customer pays/i }));
    expect(screen.queryByRole("button", { name: /example/i })).toBeNull();
    await user.type(screen.getByRole("textbox", { name: /what did you try/i }), "i added 15");
    await user.click(button(/use this message/i));
    await user.click(screen.getByRole("radio", { name: /help me with this/i }));
    await user.click(button(/finish/i));
    const code = await screen.findByLabelText<HTMLTextAreaElement>(/your answers as a code/i);
    expect(await decode(code.value, "attempt")).toMatchObject({ answer: "75", right: false, first: "help me with this", thought: "i added 15 to 60", send: "first" });
  });
});
