"use client";

import { useEffect, useMemo, useState } from "react";
import { READERS, SCORERS, WRITERS, type Label } from "@/lib/study/cards";
import { decodeAll, type ReaderCode, type ScorerCode, type WriterCode } from "@/lib/study/codes";
import { analyse, buildPack, buildScorePack, firstPer, reconcile } from "@/lib/study/analysis";
import { toPublish } from "@/lib/study/published";
import { CopyButton } from "../CopyButton";
import { ResultsTable } from "../ResultsTable";
import { LabelPicker } from "./Score";
import { useEncoded, useHash, useSaved } from "./shared";

type Read<T> = { codes: T[]; unreadable: number };
const none = { codes: [], unreadable: 0 };

function useCodes<K extends "writer" | "reader" | "scorer">(raw: string, kind: K) {
  type C = K extends "writer" ? WriterCode : K extends "reader" ? ReaderCode : ScorerCode;
  const [read, setRead] = useState<Read<C>>(none);
  useEffect(() => {
    let live = true;
    decodeAll(raw, kind).then((r) => { if (live) setRead(r as unknown as Read<C>); });
    return () => { live = false; };
  }, [raw, kind]);
  return read;
}

export function Desk() {
  return useHash() ? <Table /> : null;
}

function Table() {
  const [rawW, setRawW] = useSaved("unasked-desk-writers", "");
  const [rawR, setRawR] = useSaved("unasked-desk-readers", "");
  const [rawS, setRawS] = useSaved("unasked-desk-scorers", "");
  const [settled, setSettled] = useSaved<Record<string, Record<string, Label>>>("unasked-desk-settled", {});
  const [order, setOrder] = useSaved<number[] | null>("unasked-desk-order", null);
  const origin = window.location.origin;

  const w = useCodes(rawW, "writer");
  const r = useCodes(rawR, "reader");
  const s = useCodes(rawS, "scorer");

  const writers = useMemo(() => firstPer(w.codes, (x) => x.writer, WRITERS), [w]);
  const { pack, key } = useMemo(() => buildPack(writers.kept), [writers]);
  const rightReaders = r.codes.filter((x) => x.pack === pack.pack);
  const readers = firstPer(rightReaders, (x) => x.reader, READERS);
  const replies = buildScorePack(pack.pack, readers.kept);
  const rightScorers = s.codes.filter((x) => x.pack === replies.pack.pack);
  const scorers = firstPer(rightScorers, (x) => x.scorer, SCORERS);
  const mine = settled[replies.pack.pack] ?? {};
  const agreement = reconcile(replies.key.map((k) => k.id), scorers.kept, mine);
  const disagreed = scorers.kept.length === SCORERS
    ? replies.key.filter((k) => { const [a, b] = scorers.kept.map((x) => x.labels[k.id]); return a && b && a !== b; }) : [];
  const results = analyse(key, replies.key, agreement, { writers: writers.kept.length, readers: readers.kept.length }, "28 December 2026");

  const packCode = useEncoded(writers.kept.length === WRITERS && key.length === WRITERS * 2 ? pack : null);
  const scoreCode = useEncoded(packCode && readers.kept.length === READERS && replies.key.length === READERS * key.length ? replies.pack : null);
  const flagged = key.filter((m) => m.statesAnswer);

  return (
    <div className="narrow">
      <h1>Stranger Test desk</h1>
      <p>For the one person running the study. You can see which message came from which method, so you can’t be a reader or a scorer. Everything here stays on this device: keep the original codes in your chat as a backup.</p>

      <section className="desk-step">
        <h2>1. Send each writer a link</h2>
        <p>Draw the order once, then give the links out in that order as people agree to take part.</p>
        {order ? (
          <ol className="links">{order.map((n) => <LinkRow key={n} label={`Link for writer ${n}`} url={`${origin}/study/write#w=${n}`} />)}</ol>
        ) : (
          <button type="button" className="go" onClick={() => setOrder(draw(WRITERS))}>Draw the order</button>
        )}
      </section>

      <section className="desk-step">
        <h2>2. Collect the writers’ codes</h2>
        <Paste id="w" label="Paste them all here. Extra chat text is fine." value={rawW} onChange={setRawW}
          status={status(writers.kept.length, WRITERS, "writers", w.unreadable, writers.problems)} />
        {flagged.length > 0 && <p className="notice">{flagged.map((m) => `Writer ${m.writer}, message ${m.round}`).join("; ")}: states the final answer. Don’t change it. Log it in the notes.</p>}
      </section>

      <section className="desk-step">
        <h2>3. Send each reader a link</h2>
        {writers.kept.length < WRITERS && <p>Wait for all six writers. The links change if the messages change.</p>}
        {packCode && <ol className="links">{range(READERS).map((n) => <LinkRow key={n} label={`Link for reader ${n}`} url={`${origin}/study/read#r=${n}&pack=${packCode}`} />)}</ol>}
      </section>

      <section className="desk-step">
        <h2>4. Collect the readers’ codes</h2>
        <Paste id="r" label="Paste them all here." value={rawR} onChange={setRawR}
          status={status(readers.kept.length, READERS, "readers", r.unreadable, [...readers.problems, ...stale(r.codes.length - rightReaders.length)])} />
      </section>

      <section className="desk-step">
        <h2>5. Send each scorer a link</h2>
        {readers.kept.length < READERS && <p>Wait for all three readers.</p>}
        {scoreCode && <ol className="links">{range(SCORERS).map((n) => <LinkRow key={n} label={`Link for scorer ${n}`} url={`${origin}/study/score#s=${n}&pack=${scoreCode}`} />)}</ol>}
      </section>

      <section className="desk-step">
        <h2>6. Collect the scorers’ codes</h2>
        <Paste id="s" label="Paste them both here." value={rawS} onChange={setRawS}
          status={status(scorers.kept.length, SCORERS, "scorers", s.unreadable, [...scorers.problems, ...stale(s.codes.length - rightScorers.length)])} />
        {disagreed.length > 0 && (
          <>
            <h3>They disagreed on {disagreed.length}</h3>
            <p>Read each reply out to both scorers and let them settle it. Don’t say which message it answered. Leave it empty if they can’t agree, and it counts as unclear.</p>
            <ol className="score-list">
              {disagreed.map((d, i) => (
                <li key={d.id}>
                  <p id={`d-${d.id}`} className="reply reply-shown">{d.text}</p>
                  <LabelPicker name={`Disagreement ${i + 1}`} describedBy={`d-${d.id}`} value={mine[d.id]}
                    onChange={(l) => setSettled((all) => ({ ...all, [replies.pack.pack]: { ...all[replies.pack.pack], [d.id]: l } }))} />
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      <section className="desk-step">
        <h2>7. Results</h2>
        {writers.kept.length > 0 ? (
          <>
            {!results.complete && <p>Keep collecting codes until the cutoff. Use this incomplete summary only if the study ends early.</p>}
            <ResultsTable results={results} />
            <CopyButton text={JSON.stringify({ pilot: results }, null, 2)} disabled={false} label="Copy the results file" done="Copied. Save as src/data/results.json after the withdrawal window. Redeploy to update About." />
            <CopyButton text={JSON.stringify(toPublish(key, replies.key, agreement), null, 2)} disabled={!results.complete} label="Copy the messages for the site"
              done="Copied. Read every message first and remove any personal detail. Then save as src/data/messages.json." />
            <CopyButton text={JSON.stringify({ messages: key, replies: replies.key, scorers: scorers.kept, settled: mine, notes: readers.kept.map((x) => x.note) }, null, 2)}
              disabled={false} label="Copy the full record" done="Copied. Keep this private: check every message before publishing any of it." />
          </>
        ) : <p>A summary will appear when the first writer’s code arrives.</p>}
      </section>
    </div>
  );
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const stale = (n: number) => (n > 0 ? [`${n} came from an older link and can’t be used.`] : []);

function draw(n: number): number[] {
  const list = range(n);
  for (let i = list.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0]! % (i + 1);
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

function status(have: number, want: number, who: string, unreadable: number, problems: string[]): string {
  return [`${have} of ${want} ${who} in.`, unreadable ? `${unreadable} code${unreadable > 1 ? "s" : ""} can’t be read: ask for ${unreadable > 1 ? "them" : "it"} again.` : "", ...problems].filter(Boolean).join(" ");
}

function Paste({ id, label, value, onChange, status: text }: { id: string; label: string; value: string; onChange: (v: string) => void; status: string }) {
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={4} value={value} onChange={(e) => onChange(e.target.value)} />
      <p role="status">{text}</p>
    </>
  );
}

function LinkRow({ label, url }: { label: string; url: string }) {
  return <li><CopyButton text={url} disabled={false} label={label} done="Copied." /></li>;
}
