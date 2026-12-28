/** Study data travels as text codes that people send by hand, so no server ever holds it. */
import type { AttemptCode, AttemptCoderCode, AttemptPack } from "./attempt";
import type { CardId, Label, Method } from "./cards";

export interface WriterCode { kind: "writer"; writer: number; messages: { round: 1 | 2; card: CardId; method: Method; text: string; seconds: number }[] }
export interface ReaderPack { kind: "pack"; pack: string; items: { id: string; text: string }[] }
export interface ReaderCode { kind: "reader"; pack: string; reader: number; replies: { id: string; text: string }[]; note: string }
export interface ScorePack { kind: "score"; pack: string; items: { id: string; text: string }[] }
export interface ScorerCode { kind: "scorer"; pack: string; scorer: number; labels: Record<string, Label> }
export type Code = WriterCode | ReaderPack | ReaderCode | ScorePack | ScorerCode | AttemptCode | AttemptPack | AttemptCoderCode;

/** 1 is squeezed. 0 is plain, for older phones that can't squeeze. */
const PREFIX = /UNASKED([01])\./g;

/** A short, stable fingerprint. Not for security, only to notice cut-off or mismatched codes. */
export function fingerprint(text: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  return (a >>> 0).toString(36).padStart(7, "0");
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const writer = stream.writable.getWriter();
  // Errors surface on the readable side too; don't leave these unhandled.
  writer.write(bytes as BufferSource).catch(() => {});
  writer.close().catch(() => {});
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

/** Letters, digits, "-" and "." only. Chat apps turn "_", "*" and "~" into formatting. */
function toText(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, ".").replace(/=+$/, "");
}

const fromText = (text: string): Uint8Array => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/\./g, "/")), (c) => c.charCodeAt(0));

export async function encode(code: Code): Promise<string> {
  const json = JSON.stringify(code);
  const plain = new TextEncoder().encode(json);
  let kind = "1";
  let body: string;
  try {
    body = toText(await pipe(plain, new CompressionStream("deflate-raw")));
  } catch {
    kind = "0"; // Someone's answers must never be stuck on an old phone.
    body = toText(plain);
  }
  // The length lets us ignore anything stuck to the end. The last letter is padding, since some apps drop a final ".".
  return `UNASKED${kind}.${fingerprint(json)}.${body.length}.${body}x`;
}

const isText = (v: unknown) => typeof v === "string";
const isList = (v: unknown) => Array.isArray(v) && v.every((i) => typeof i === "object" && i !== null);
const isTable = (v: unknown) => typeof v === "object" && v !== null && !Array.isArray(v);

/** A code with parts missing can't come from our pages, and must not break the desk. */
function complete(c: Code): boolean {
  switch (c.kind) {
    case "attempt": return [c.id, c.answer, c.first, c.thought, c.second, c.why].every(isText) && typeof c.right === "boolean";
    case "attempt-pack": return isText(c.pack) && isList(c.items) && c.items.every((i) => [i.id, i.text, i.thought].every(isText));
    case "attempt-coder": return isText(c.pack) && isTable(c.judgements) && Object.values(c.judgements).every(isTable);
    case "writer": return isList(c.messages) && c.messages.every((m) => isText(m.text));
    case "pack": case "score": return isText(c.pack) && isList(c.items) && c.items.every((i) => [i.id, i.text].every(isText));
    case "reader": return isText(c.pack) && isList(c.replies) && c.replies.every((r) => [r.id, r.text].every(isText));
    case "scorer": return isText(c.pack) && isTable(c.labels);
    default: return false;
  }
}

/** Whatever follows the first code in the text. */
function after(raw: string): string {
  const m = raw.replace(/\s+/g, "").match(/^UNASKED[01]\.[a-z0-9]+\.(\d+)\./);
  if (!m) return "";
  let left = m[0].length + Number(m[1]) + 1; // The last letter is padding.
  for (let i = 0; i < raw.length; i++) if (!/\s/.test(raw[i]!) && --left === 0) return raw.slice(i + 1);
  return "";
}

/** Reads the first code in the text. Null when it is damaged or incomplete. Spaces and line breaks are ignored. */
export async function decode<K extends Code["kind"]>(raw: string, kind: K): Promise<Extract<Code, { kind: K }> | null> {
  const m = raw.replace(/\s+/g, "").match(/UNASKED([01])\.([a-z0-9]+)\.(\d+)\.(.*)/s);
  if (!m) return null;
  const [, type, sum, length, rest] = m;
  const body = rest!.slice(0, Number(length));
  if (body.length !== Number(length)) return null;
  try {
    const bytes = fromText(body);
    const json = new TextDecoder().decode(type === "1" ? await pipe(bytes, new DecompressionStream("deflate-raw")) : bytes);
    if (fingerprint(json) !== sum) return null;
    const code = JSON.parse(json) as Code;
    return code.kind === kind && complete(code) ? (code as Extract<Code, { kind: K }>) : null;
  } catch {
    return null;
  }
}

/** Finds every code in a pasted chat, even back to back or split over lines. Counts what looks like a code but can't be read. */
export async function decodeAll<K extends Code["kind"]>(raw: string, kind: K) {
  const starts = [...raw.matchAll(PREFIX)].map((m) => m.index);
  const pieces = starts.map((at, i) => raw.slice(at, starts[i + 1]));
  const read = await Promise.all(pieces.map((p) => decode(p, kind)));
  // A code that lost its beginning leaves one long run of letters behind, before or after a good one.
  const loose = [starts.length ? raw.slice(0, starts[0]) : raw, ...pieces.filter((_, i) => read[i] !== null).map(after)];
  const headless = loose.reduce((n, t) => n + (t.match(/[A-Za-z0-9.-]{60,}/g)?.length ?? 0), 0);
  return { codes: read.filter((c) => c !== null), unreadable: read.filter((c) => c === null).length + headless };
}

/** The same seed always gives the same order, so a reload never reshuffles someone's page. */
export function shuffled<T>(items: readonly T[], seed: string): T[] {
  return items
    .map((item, i) => ({ item, key: fingerprint(`${seed}/${i}`) }))
    .sort((x, y) => (x.key < y.key ? -1 : 1))
    .map((x) => x.item);
}
