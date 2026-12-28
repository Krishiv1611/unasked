/** Joins messages, replies and labels. Reports counts only: no significance, no averages. */
import { cardById, cards, READERS, schedule, SCORERS, statesAnswer, WRITERS, type CardId, type Label, type Method } from "./cards";
import { fingerprint, shuffled, type ReaderCode, type ReaderPack, type ScorePack, type ScorerCode, type WriterCode } from "./codes";

export interface KeyedMessage { id: string; writer: number; round: 1 | 2; card: CardId; method: Method; text: string; seconds: number; statesAnswer: boolean }
export interface KeyedReply { id: string; message: string; reader: number; text: string }

/** One entry per person. A second code from the same person is ignored and reported, never merged. */
export function firstPer<T>(items: T[], who: (t: T) => number, max: number) {
  const kept = new Map<number, T>();
  const problems: string[] = [];
  for (const item of items) {
    const n = who(item);
    if (!Number.isInteger(n) || n < 1 || n > max) problems.push(`Number ${n} isn't in this study.`);
    else if (kept.has(n)) { if (JSON.stringify(kept.get(n)) !== JSON.stringify(item)) problems.push(`Number ${n} sent two different codes. Only the first is used.`); }
    else kept.set(n, item);
  }
  return { kept: [...kept.values()].sort((a, b) => who(a) - who(b)), problems };
}

export function buildPack(writers: WriterCode[]): { pack: ReaderPack; key: KeyedMessage[] } {
  const all = writers.flatMap((w) => w.messages
    .filter((m) => { const t = schedule[w.writer]?.[m.round - 1]; return t?.card === m.card && t.method === m.method && m.text.trim(); })
    .map((m) => ({ ...m, writer: w.writer })));
  const packId = fingerprint(JSON.stringify(all));
  const key = shuffled(all, packId).map((m, i) => ({ ...m, id: `m${i + 1}`, statesAnswer: statesAnswer(m.text, m.card) }));
  return { key, pack: { kind: "pack", pack: packId, items: key.map(({ id, text }) => ({ id, text })) } };
}

export function buildScorePack(packId: string, readers: ReaderCode[]): { pack: ScorePack; key: KeyedReply[] } {
  const all = readers.flatMap((r) => r.replies.filter((x) => x.text.trim()).map((x) => ({ message: x.id, reader: r.reader, text: x.text })));
  const id = fingerprint(packId + JSON.stringify(all));
  const key = shuffled(all, id).map((r, i) => ({ ...r, id: `q${i + 1}` }));
  return { key, pack: { kind: "score", pack: id, items: key.map(({ id: q, text }) => ({ id: q, text })) } };
}

export interface Agreement { final: Record<string, Label>; open: string[]; agreed: number; both: number }

/** Open cases go to a masked discussion. Anything still open counts as ambiguous. */
export function reconcile(ids: string[], scorers: ScorerCode[], settled: Record<string, Label>): Agreement {
  const [a, b] = scorers;
  const out: Agreement = { final: {}, open: [], agreed: 0, both: 0 };
  if (!a || !b) return out;
  for (const id of ids) {
    const [x, y] = [a.labels[id], b.labels[id]];
    if (!x || !y) continue;
    out.both++;
    if (x === y) { out.agreed++; out.final[id] = x; continue; }
    if (settled[id]) out.final[id] = settled[id];
    else { out.open.push(id); out.final[id] = "ambiguous"; }
  }
  return out;
}

export interface Cell { round: 1 | 2; hits: number; scored: number; complete: boolean; success: boolean }
export type Outcome = "unasked only" | "form only" | "both" | "neither" | "incomplete";
export interface Row { card: CardId; listed: boolean; U: Cell | null; P: Cell | null; outcome: Outcome }
export interface Results {
  ranOn: string;
  writers: number; readers: number;
  complete: boolean;
  rows: Row[];
  tally: Record<Outcome, number>;
  successes: { U: number; P: number };
  firstRound: { U: { success: number; of: number }; P: { success: number; of: number } };
  agreement: { agreed: number; of: number; unsettled: number };
}

export function analyse(messages: KeyedMessage[], replies: KeyedReply[], agreement: Agreement, people: { writers: number; readers: number }, ranOn: string): Results {
  const cell = (card: CardId, method: Method): Cell | null => {
    const m = messages.find((x) => x.card === card && x.method === method);
    if (!m) return null;
    const scored = replies.filter((r) => r.message === m.id && agreement.final[r.id]);
    const hits = scored.filter((r) => agreement.final[r.id] === card).length;
    const complete = scored.length === READERS;
    return { round: m.round, hits, scored: scored.length, complete, success: complete && hits >= 2 };
  };
  const rows: Row[] = cards.map(({ id, listed }) => {
    const [U, P] = [cell(id, "U"), cell(id, "P")];
    const outcome: Outcome = !U?.complete || !P?.complete ? "incomplete"
      : U.success && P.success ? "both" : U.success ? "unasked only" : P.success ? "form only" : "neither";
    return { card: id, listed, U, P, outcome };
  });
  const tally: Results["tally"] = { "unasked only": 0, "form only": 0, both: 0, neither: 0, incomplete: 0 };
  for (const r of rows) tally[r.outcome]++;
  const paired = rows.filter((r) => r.outcome !== "incomplete");
  const first = (m: Method) => {
    const cells = rows.map((r) => r[m]).filter((c): c is Cell => c?.round === 1 && c.complete);
    return { success: cells.filter((c) => c.success).length, of: cells.length };
  };
  return {
    ranOn, ...people, rows, tally,
    complete: people.writers === WRITERS && people.readers === READERS && tally.incomplete === 0,
    successes: { U: paired.filter((r) => r.U!.success).length, P: paired.filter((r) => r.P!.success).length },
    firstRound: { U: first("U"), P: first("P") },
    agreement: { agreed: agreement.agreed, of: agreement.both, unsettled: agreement.open.length },
  };
}

/** The sentence we promised in advance, whichever way it falls. */
export function verdict(r: Results): string {
  if (!r.complete) return "The pilot is incomplete, so we report what we saw and compare nothing.";
  const { U, P } = r.successes;
  const count = `At least two of three readers asked about the intended thought on ${U} of 6 cards with Unasked and ${P} of 6 with the plain form.`;
  if (U > P) return `${count} This is one small group. It needs repeating before anyone claims an advantage.`;
  if (U === P) return `It was a tie. We found no advantage over three blanks. ${count}`;
  return `The plain form did better. ${count}`;
}

export const describeCard = (id: CardId) => cardById[id].scenario;
export { SCORERS };
