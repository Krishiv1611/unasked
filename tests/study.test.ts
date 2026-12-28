import { describe, expect, it } from "vitest";
import { cards, labels, plainForm, schedule, statesAnswer, type CardId, type Label } from "@/lib/study/cards";
import { decode, decodeAll, encode, shuffled, type ReaderCode, type ScorerCode, type WriterCode } from "@/lib/study/codes";
import { analyse, buildPack, buildScorePack, firstPer, reconcile, verdict } from "@/lib/study/analysis";
import { examples } from "@/lib/lesson";

const writer = (w: number): WriterCode => ({ kind: "writer", writer: w, messages: schedule[w]!.map((t, i) => ({ round: (i + 1) as 1 | 2, ...t, text: `message ${t.method}${t.card} “é ÷”`, seconds: 60 })) });
const writers = [1, 2, 3, 4, 5, 6].map(writer);

/** Runs the whole study. `hit` decides whether a given reply is on target. */
function run(hit: (card: CardId, method: "U" | "P", reader: number) => boolean, opts: { readers?: number; writers?: WriterCode[]; disagreeOn?: number } = {}) {
  const ws = opts.writers ?? writers;
  const { pack, key } = buildPack(ws);
  const readers: ReaderCode[] = Array.from({ length: opts.readers ?? 3 }, (_, i) => ({
    kind: "reader", pack: pack.pack, reader: i + 1, note: "", replies: pack.items.map((m) => ({ id: m.id, text: `reply ${i + 1} to ${m.id}` })) }));
  const scored = buildScorePack(pack.pack, readers);
  const truth: Record<string, Label> = {};
  for (const r of scored.key) { const m = key.find((k) => k.id === r.message)!; truth[r.id] = hit(m.card, m.method, r.reader) ? m.card : "generic"; }
  const s = (n: number, l: Record<string, Label>): ScorerCode => ({ kind: "scorer", pack: scored.pack.pack, scorer: n, labels: l });
  const other = { ...truth };
  Object.keys(other).slice(0, opts.disagreeOn ?? 0).forEach((id) => { other[id] = "answer"; });
  const ids = scored.key.map((k) => k.id);
  return { pack, key, scored, results: (settled: Record<string, Label> = {}) => analyse(key, scored.key, reconcile(ids, [s(1, truth), s(2, other)], settled), { writers: ws.length, readers: readers.length }, "test") };
}

describe("the schedule", () => {
  it("is balanced", () => {
    const turns = Object.values(schedule).flat();
    for (const m of ["U", "P"]) expect(turns.filter((t) => t.method === m).map((t) => t.card).sort().join("")).toBe("ABCDEF");
    for (const [a, b] of Object.values(schedule)) {
      expect(a.method).not.toBe(b.method);
      expect(cards.find((c) => c.id === a.card)!.answer).not.toBe(cards.find((c) => c.id === b.card)!.answer);
    }
    expect(Object.values(schedule).filter(([a]) => a.method === "U")).toHaveLength(3);
  });

  it("has two cards per wrong answer, and D and F stay outside our examples", () => {
    expect(["75", "45", "240"].map((a) => cards.filter((c) => c.answer === a).length)).toEqual([2, 2, 2]);
    expect(cards.filter((c) => !c.listed).map((c) => c.id)).toEqual(["D", "F"]);
    expect([60 * 1.25, 60 * 0.75, 60 - 15, 60 / 0.25]).toEqual([75, 45, 45, 240]);
    for (const c of cards) for (const e of examples) expect(e.thought).not.toBe(c.scenario);
  });

  it("notices a stated answer but not the 75% in the lesson", () => {
    expect(statesAnswer("i got $75", "A")).toBe(true);
    expect(statesAnswer("why is it 75.", "A")).toBe(true);
    for (const t of ["the customer pays 75% of it", "0.75x = 60", "75 percent"]) expect(statesAnswer(t, "A"), t).toBe(false);
  });

  it("builds the plain form's sentence", () => {
    expect(plainForm("step 1", "halving it.", "see why")).toBe("I follow step 1. I tried halving it. Could you help me see why?");
  });
});

describe("codes", () => {
  it("survive a round trip and a messy chat", async () => {
    const code = await encode(writers[0]!);
    expect(await decode(code, "writer")).toEqual(writers[0]);
    expect(await decode(`here you go: ${code.slice(0, 40)}\n ${code.slice(40)}`, "writer")).toEqual(writers[0]);
    const chat = `[2:10 pm] Sam: ${code}\n[2:12 pm] Lee: ${await encode(writers[1]!)}\nUNASKED1.broken.zzz`;
    const all = await decodeAll(chat, "writer");
    expect(all.codes.map((c) => c.writer)).toEqual([1, 2]);
    expect(all.unreadable).toBe(1);
  });

  it("refuse damaged, cut-off or wrong-kind codes", async () => {
    const code = await encode(writers[0]!);
    for (const bad of ["", "hello", code.slice(0, -5), code.slice(0, 20), code.slice(0, 60) + (code[60] === "A" ? "B" : "A") + code.slice(61)]) expect(await decode(bad, "writer")).toBeNull();
    expect(await decode(code, "reader")).toBeNull();
  });

  it("survive everything a chat app does to them", async () => {
    const [a, b, c] = await Promise.all(writers.slice(0, 3).map((w) => encode(w))) as [string, string, string];
    expect(a).toMatch(/^[A-Za-z0-9.-]+$/); // nothing a chat app would turn into bold or italics
    const read = async (chat: string) => (await decodeAll(chat, "writer")).codes.map((w) => w.writer);
    expect(await read(a + b + c)).toEqual([1, 2, 3]);
    expect(await read(`${a}thanks! ${b}.`)).toEqual([1, 2]);
    expect(await read(`${a.slice(0, 50)}\n${a.slice(50)}\n${b}`)).toEqual([1, 2]);
    expect(await read(a.slice(0, -1))).toEqual([1]);
  });

  it("say so when one can't be read", async () => {
    const a = await encode(writers[0]!);
    expect((await decodeAll(a.slice(12), "writer")).unreadable).toBe(1);
    expect((await decodeAll(a.slice(0, -20), "writer")).unreadable).toBe(1);
    expect(await decodeAll("see you at 5, https://unasked.example/study/solve", "writer")).toEqual({ codes: [], unreadable: 0 });
  });

  it("still work on a phone too old to squeeze them", async () => {
    const real = globalThis.CompressionStream;
    // @ts-expect-error an old browser simply doesn't have it
    delete globalThis.CompressionStream;
    const code = await encode(writers[0]!);
    globalThis.CompressionStream = real;
    expect(code.startsWith("UNASKED0.")).toBe(true);
    expect(await decode(code, "writer")).toEqual(writers[0]);
  });

  it("keep a full reader link short enough to send", async () => {
    const long = writers.map((w) => ({ ...w, messages: w.messages.map((m, i) => ({ ...m, text: `I'm fine up to step 1. Step 2 loses me: “The customer pays 75% of that price.” ${w.writer}${i} I tried something with words that vary ${w.writer * 7919 + i} and I want to know why it fails?` })) }));
    expect((await encode(buildPack(long).pack)).length).toBeLessThan(2500);
  });

  it("shuffle the same way every time and lose nothing", () => {
    const xs = Array.from({ length: 36 }, (_, i) => i);
    expect(shuffled(xs, "a")).toEqual(shuffled(xs, "a"));
    expect(shuffled(xs, "a")).not.toEqual(shuffled(xs, "b"));
    expect([...shuffled(xs, "a")].sort((p, q) => p - q)).toEqual(xs);
  });
});

describe("masking", () => {
  it("gives readers and scorers nothing but words", () => {
    const { pack, scored } = run(() => true);
    expect(pack.items).toHaveLength(12);
    expect(scored.pack.items).toHaveLength(36);
    for (const i of [...pack.items, ...scored.pack.items]) expect(Object.keys(i).sort()).toEqual(["id", "text"]);
  });

  it("drops a message that doesn't match the schedule", () => {
    const w = writer(1);
    w.messages[0]!.card = "F";
    expect(buildPack([w]).key).toHaveLength(1);
  });

  it("uses only one code per person and says so", () => {
    const again = { ...writer(1), messages: [] };
    const { kept, problems } = firstPer([writer(1), writer(1), again, { ...writer(2), writer: 9 }], (w) => w.writer, 6);
    expect(kept).toHaveLength(1);
    expect(problems).toHaveLength(2);
  });
});

describe("scoring", () => {
  it("needs two hits out of three", () => {
    const r = run((_c, m, reader) => (m === "U" ? reader <= 2 : reader === 1)).results();
    expect(r.complete).toBe(true);
    expect(r.tally["unasked only"]).toBe(6);
    expect(r.rows[0]).toMatchObject({ U: { hits: 2, success: true }, P: { hits: 1, success: false } });
    expect(r.firstRound).toEqual({ U: { success: 3, of: 3 }, P: { success: 0, of: 3 } });
  });

  it("counts every outcome, and reports a loss or tie as plainly as a win", () => {
    const mixed = run((c, m) => (c === "A" ? true : c === "B" ? m === "U" : c === "C" || c === "D" ? m === "P" : false)).results();
    expect(mixed.tally).toEqual({ both: 1, "unasked only": 1, "form only": 2, neither: 2, incomplete: 0 });
    expect(verdict(mixed)).toMatch(/plain form did better/);
    expect(verdict(run(() => true).results())).toMatch(/tie/);
    expect(verdict(run((_c, m) => m === "U").results())).toMatch(/needs repeating/);
  });

  it("compares nothing when people are missing", () => {
    const two = run(() => true, { readers: 2 }).results();
    expect(two.tally.incomplete).toBe(6);
    expect(verdict(two)).toMatch(/incomplete/);
    const short = run(() => true, { writers: writers.slice(0, 5) }).results();
    expect(short.complete).toBe(false);
    expect(short.tally.incomplete).toBe(2);
  });

  it("treats an unsettled disagreement as ambiguous, and accepts a settled one", () => {
    const s = run(() => true, { disagreeOn: 36 });
    expect(s.results().successes).toEqual({ U: 0, P: 0 });
    expect(s.results().agreement).toEqual({ agreed: 0, of: 36, unsettled: 36 });
    const settled = Object.fromEntries(s.scored.key.map((r) => [r.id, s.key.find((k) => k.id === r.message)!.card as Label]));
    expect(s.results(settled).successes).toEqual({ U: 6, P: 6 });
    expect(labels).toHaveLength(9);
  });
});
