/** The Real Attempt Test: people who are really stuck, not acting. See study/ATTEMPT-PROTOCOL.md. */
import { fingerprint, shuffled } from "./codes";

export type SendChoice = "first" | "second" | "neither";
export interface AttemptCode {
  kind: "attempt";
  id: string;
  /** What they typed, or an empty string for "I don't know". */
  answer: string;
  right: boolean;
  first: string;
  thought: string;
  second: string;
  send: SendChoice | null;
  why: string;
  /** How many people had already answered on this phone. Missing means none. */
  earlier?: number;
}
export interface AttemptPack { kind: "attempt-pack"; pack: string; items: { id: string; text: string; thought: string }[] }
export type MessageCode = "T" | "A" | "S" | "V";
export type Match = "yes" | "partly" | "no";
export interface Judgement { code: MessageCode; match: Match }
export interface AttemptCoderCode { kind: "attempt-coder"; pack: string; coder: number; judgements: Record<string, Judgement> }

export const CODERS = 2;
export const messageCodes: Record<MessageCode, string> = {
  T: "Says what they tried or thought",
  A: "Gives an answer, but not how",
  S: "Names the part they don’t get",
  V: "Only says they need help",
};

/** "$75", "75.00" and "i think 75 dollars" are the same answer. Working with several numbers isn't an answer yet. */
export function readAnswer(text: string): number | null {
  const found = text
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))
    .replace(/(?<=\p{L})\./gu, " ") // "Rs.80" is 80, not 0.8.
    .replace(/,(?=\d{3}\b)/g, "")
    .match(/-?\d*\.?\d+(?:\s*%)?/g);
  // "80%" isn't a price, so ask again instead of calling it right.
  return found?.length === 1 && !found[0]!.endsWith("%") ? Number(found[0]) : null;
}

export const isRight = (text: string): boolean => readAnswer(text) === 80;

export interface KeyedAttemptMessage { id: string; person: string; which: "first" | "second"; text: string; thought: string }

/** Only people who wrote both messages are coded, so every comparison is within one person. */
export function buildAttemptPack(attempts: AttemptCode[]): { pack: AttemptPack; key: KeyedAttemptMessage[] } {
  const both = attempts
    .filter((a) => !a.right && a.first.trim() && a.second.trim() && a.thought.trim())
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const all = both.flatMap((a) => (["first", "second"] as const).map((which) => ({ person: a.id, which, text: a[which], thought: a.thought })));
  const packId = fingerprint(JSON.stringify(all));
  const key = shuffled(all, packId).map((m, i) => ({ ...m, id: `n${i + 1}` }));
  return { key, pack: { kind: "attempt-pack", pack: packId, items: key.map(({ id, text, thought }) => ({ id, text, thought })) } };
}

export interface Settled { T?: boolean; match?: boolean }
export interface AttemptAgreement {
  T: Record<string, boolean>;
  match: Record<string, boolean>;
  /** Messages where the coders differ on something we report. */
  differ: { id: string; on: ("T" | "match")[] }[];
  /** Messages they never settled. These count as "no". */
  unsettled: number;
  sameCode: number;
  sameMatch: number;
  coded: number;
}

export function settleAttempts(ids: string[], coders: AttemptCoderCode[], settled: Record<string, Settled>): AttemptAgreement {
  const [a, b] = coders;
  const out: AttemptAgreement = { T: {}, match: {}, differ: [], unsettled: 0, sameCode: 0, sameMatch: 0, coded: 0 };
  if (!a || !b) return out;
  for (const id of ids) {
    const [x, y] = [a.judgements[id], b.judgements[id]];
    if (!x || !y) continue;
    out.coded++;
    if (x.code === y.code) out.sameCode++;
    if (x.match === y.match) out.sameMatch++;
    const [xT, yT, xM, yM] = [x.code === "T", y.code === "T", x.match === "yes", y.match === "yes"];
    // Unsettled counts against the message, whichever one it is.
    out.T[id] = xT === yT ? xT : (settled[id]?.T ?? false);
    out.match[id] = xM === yM ? xM : (settled[id]?.match ?? false);
    const on = [...(xT !== yT ? (["T"] as const) : []), ...(xM !== yM ? (["match"] as const) : [])];
    if (on.length) out.differ.push({ id, on });
    if (on.some((what) => settled[id]?.[what] === undefined)) out.unsettled++;
  }
  return out;
}

export interface AttemptResults {
  ranOn: string;
  people: number;
  right: number;
  noAnswer: number;
  /** Wrong answers, commonest first. */
  wrong: { answer: string; people: number }[];
  /** Null until both coders have finished, or when too few people wrote both messages. */
  messages: {
    people: number;
    triedFirst: number;
    triedSecond: number;
    matchFirst: number;
    matchSecond: number;
    /** People whose second message matched when their first did not, and the other way round. */
    gained: number;
    lost: number;
    send: Record<SendChoice, number>;
    sameCode: number;
    sameMatch: number;
    unsettled: number;
    coded: number;
  } | null;
  tooFew: boolean;
  /** Set when the sorting of the messages isn't trusted enough to report. Holds only which message people would send. */
  unreported?: { people: number; send: Record<SendChoice, number> };
}

export const MIN_PEOPLE = 5;

export function analyseAttempts(attempts: AttemptCode[], key: KeyedAttemptMessage[], agreement: AttemptAgreement, ranOn: string): AttemptResults {
  const counts = new Map<string, number>();
  for (const a of attempts) {
    if (a.right) continue;
    const n = readAnswer(a.answer);
    if (n !== null) counts.set(String(n), (counts.get(String(n)) ?? 0) + 1);
  }
  const wrong = [...counts].map(([answer, people]) => ({ answer, people })).sort((x, y) => y.people - x.people || Number(x.answer) - Number(y.answer));
  const people = key.length / 2;
  const done = key.length > 0 && agreement.coded === key.length;
  const count = (which: "first" | "second", table: Record<string, boolean>) => key.filter((m) => m.which === which && table[m.id]).length;
  const included = new Set(key.map((m) => m.person));
  const matched = (person: string, which: "first" | "second") => key.some((m) => m.person === person && m.which === which && agreement.match[m.id]);
  const gained = [...included].filter((p) => matched(p, "second") && !matched(p, "first")).length;
  const lost = [...included].filter((p) => matched(p, "first") && !matched(p, "second")).length;
  const send: Record<SendChoice, number> = { first: 0, second: 0, neither: 0 };
  for (const a of attempts) if (included.has(a.id) && a.send) send[a.send]++;
  return {
    ranOn,
    people: attempts.length,
    right: attempts.filter((a) => a.right).length,
    noAnswer: attempts.filter((a) => !a.right && readAnswer(a.answer) === null).length,
    wrong,
    tooFew: people < MIN_PEOPLE,
    messages: done && people >= MIN_PEOPLE
      ? {
          people,
          triedFirst: count("first", agreement.T), triedSecond: count("second", agreement.T),
          matchFirst: count("first", agreement.match), matchSecond: count("second", agreement.match), gained, lost,
          send, sameCode: agreement.sameCode, sameMatch: agreement.sameMatch, unsettled: agreement.unsettled, coded: agreement.coded,
        }
      : null,
  };
}

/** The bar set before anyone took part: chance alone would do this well at most 5 times in 100 (an exact sign test). */
export function passesBar(gained: number, lost: number): boolean {
  const n = gained + lost;
  let ways = 0;
  for (let k = gained, c = choose(n, gained); k <= n; c = (c * (n - k)) / (k + 1), k++) ways += c;
  return n > 0 && ways / 2 ** n <= 0.05;
}
const choose = (n: number, k: number): number => (k === 0 ? 1 : (choose(n, k - 1) * (n - k + 1)) / k);

/** The sentences we promised in advance, whichever way it falls. */
export function attemptVerdict(r: AttemptResults): string[] {
  const m = r.messages;
  if (!m) return [r.tooFew ? "Too few people got stuck and wrote both messages, so we compare nothing." : "The messages haven’t been sorted yet."];
  const out = [`Asking in their own words, ${m.triedFirst} of ${m.people} said what they had tried or thought.`];
  if (m.triedFirst / m.people >= 0.5) out.push("That is half or more, so the problem is smaller here than we thought.");
  out.push(`${m.matchFirst} of ${m.people} first messages told a friend what the person was really thinking. With Unasked, it was ${m.matchSecond} of ${m.people}.`);
  if (m.matchSecond === m.matchFirst) out.push("So Unasked made no difference to that.");
  if (m.matchSecond < m.matchFirst) out.push("So the first messages did better.");
  if (m.matchSecond > m.matchFirst) {
    out.push(`${m.gained} ${m.gained === 1 ? "person" : "people"} became clearer and ${m.lost} became less clear. ${passesBar(m.gained, m.lost) ? "That passes the bar we set in advance." : "By the bar we set in advance, that’s too close to call."}`);
  }
  return out;
}

/** One entry per person. A different second code with the same id is reported, never merged. */
export function uniqueAttempts(codes: AttemptCode[]): { kept: AttemptCode[]; problems: string[] } {
  const kept = new Map<string, AttemptCode>();
  const problems: string[] = [];
  for (const c of codes) {
    const old = kept.get(c.id);
    if (!old) kept.set(c.id, c);
    else if (JSON.stringify(old) !== JSON.stringify(c)) problems.push("One person sent two different codes. Only the first is used.");
  }
  return { kept: [...kept.values()], problems };
}
