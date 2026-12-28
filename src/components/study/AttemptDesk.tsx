"use client";

import { useEffect, useMemo, useState } from "react";
import { analyseAttempts, buildAttemptPack, CODERS, MIN_PEOPLE, settleAttempts, uniqueAttempts, type AttemptCode, type AttemptCoderCode, type Settled } from "@/lib/study/attempt";
import { toPublishPairs } from "@/lib/study/attemptMessages";
import { decodeAll } from "@/lib/study/codes";
import { firstPer } from "@/lib/study/analysis";
import { AttemptTable } from "../AttemptTable";
import { CopyButton } from "../CopyButton";
import { useEncoded, useHash, useSaved } from "./shared";

export function AttemptDesk() {
  return useHash() ? <Table /> : null;
}

function Table() {
  const [rawA, setRawA] = useSaved("unasked-attempt-desk", "");
  const [rawC, setRawC] = useSaved("unasked-attempt-desk-coders", "");
  const [closed, setClosed] = useSaved("unasked-attempt-desk-closed", false);
  const [rawOut, setRawOut] = useSaved("unasked-attempt-desk-out", "");
  const [outAtClose, setOutAtClose] = useSaved<string[]>("unasked-attempt-desk-out-at-close", []);
  const [atClose, setAtClose] = useSaved("unasked-attempt-desk-kept-at-close", "");
  const [{ out, badOut }, setOut] = useState<{ out: string[]; badOut: number }>({ out: [], badOut: 0 });
  useEffect(() => { let live = true; decodeAll(rawOut, "attempt").then((r) => { if (live) setOut({ out: r.codes.map((c) => c.id), badOut: r.unreadable + (rawOut.trim() && !r.codes.length && !r.unreadable ? 1 : 0) }); }); return () => { live = false; }; }, [rawOut]);
  const [settled, setSettled] = useSaved<Record<string, Record<string, Settled>>>("unasked-attempt-desk-settled", {});
  const [attempts, setAttempts] = useState<{ codes: AttemptCode[]; unreadable: number }>({ codes: [], unreadable: 0 });
  const [coders, setCoders] = useState<{ codes: AttemptCoderCode[]; unreadable: number }>({ codes: [], unreadable: 0 });
  useEffect(() => { let live = true; decodeAll(rawA, "attempt").then((r) => { if (live) setAttempts(r); }); return () => { live = false; }; }, [rawA]);
  useEffect(() => { let live = true; decodeAll(rawC, "attempt-coder").then((r) => { if (live) setCoders(r); }); return () => { live = false; }; }, [rawC]);

  const people = useMemo(() => uniqueAttempts(attempts.codes), [attempts]);
  const staying = people.kept.filter((p) => !out.includes(p.id));
  // Someone who withdraws after the links go out is left out of the results. The links themselves must not change.
  const { pack, key: whole } = useMemo(() => buildAttemptPack(people.kept.filter((p) => !(closed ? outAtClose : out).includes(p.id))), [people, closed, outAtClose, out]);
  const key = whole.filter((k) => !out.includes(k.person));
  const strangers = out.filter((id) => !people.kept.some((p) => p.id === id)).length;
  const reused = staying.filter((p) => (p.earlier ?? 0) > 0).length;
  const toggle = () => {
    // Closing again with the same people keeps the links the coders already have.
    const kept = people.kept.map((p) => p.id).sort().join();
    if (!closed && kept !== atClose) {
      setOutAtClose(out);
      setAtClose(kept);
    }
    setClosed(!closed);
  };
  const right = coders.codes.filter((c) => c.pack === pack.pack);
  const two = firstPer(right, (c) => c.coder, CODERS);
  const mine = settled[pack.pack] ?? {};
  const agreement = settleAttempts(key.map((k) => k.id), two.kept, mine);
  const results = analyseAttempts(staying, key, agreement, "28 December 2026");
  const packCode = useEncoded(closed && key.length ? pack : null);
  const origin = window.location.origin;
  const settle = (id: string, on: "T" | "match", value: boolean) =>
    setSettled((all) => ({ ...all, [pack.pack]: { ...all[pack.pack], [id]: { ...all[pack.pack]?.[id], [on]: value } } }));

  return (
    <div className="narrow">
      <h1>Real Attempt desk</h1>
      <p>For the one person running it. You can see which message came first, so you can’t be a coder. Keep the original codes in your chat as a backup.</p>

      <section className="desk-step">
        <h2>1. Send this link to as many adults as you can</h2>
        <p>One link for everyone, until 5 pm IST. Don’t send it to anyone who has seen Unasked or is in the Stranger Test.</p>
        <CopyButton text={`${origin}/study/solve`} disabled={false} label="Copy the link" done="Copied." />
      </section>

      <section className="desk-step">
        <h2>2. Collect the codes</h2>
        <label htmlFor="a">Paste them all here. Extra chat text is fine.</label>
        <textarea id="a" rows={5} value={rawA} disabled={closed} onPaste={(e) => pasteAtEnd(e, setRawA)} onChange={(e) => setRawA(e.target.value)} />
        <p role="status">
          {staying.length} people. {results.right} got it right. {key.length / 2} wrote both messages.
          {attempts.unreadable > 0 && ` ${attempts.unreadable} can’t be read: ask for them again.`} {people.problems.join(" ")}
        </p>
        {reused > 0 && <p className="notice">{reused} came from a phone someone had already answered on. Ask if it was really a different person. If not, take that code out below and write it in the log.</p>}
        <p className="small">Check that this number matches how many people sent you a code.</p>
        <label htmlFor="out">If anyone takes their answers back, paste their code here</label>
        <textarea id="out" rows={2} value={rawOut} onPaste={(e) => pasteAtEnd(e, setRawOut)} onChange={(e) => setRawOut(e.target.value)} />
        {badOut > 0 && <p role="alert" className="notice"><strong>That code can’t be read, so nobody was taken out for it.</strong> Find their code in the box above and paste the whole of it here.</p>}
        {strangers > 0 && <p role="alert" className="notice">{strangers} of these codes don’t match anyone above.</p>}
        {out.length > 0 && <p role="status">{people.kept.length - staying.length} taken out. Write it in the method’s log.</p>}
        <button type="button" className={closed ? "go go-second" : "go"} disabled={!staying.length} onClick={toggle}>
          {closed ? "Reopen collection" : "Close collection"}
        </button>
        {closed && <p className="small">Reopening and adding anyone changes the coders’ links, and they would have to start again.</p>}
      </section>

      <section className="desk-step">
        <h2>3. Send each coder a link</h2>
        {!closed && <p>Close collection first, so the links don’t change.</p>}
        {closed && key.length / 2 < MIN_PEOPLE && <p>Fewer than {MIN_PEOPLE} people wrote both messages. The method says we compare nothing, so no coders are needed.</p>}
        {packCode && key.length / 2 >= MIN_PEOPLE && (
          <ol className="links">
            {[1, 2].map((n) => <li key={n}><CopyButton text={`${origin}/study/check#c=${n}&pack=${packCode}`} disabled={false} label={`Link for coder ${n}`} done="Copied." /></li>)}
          </ol>
        )}
      </section>

      <section className="desk-step">
        <h2>4. Collect the coders’ codes</h2>
        <label htmlFor="c">Paste them both here.</label>
        <textarea id="c" rows={4} value={rawC} onPaste={(e) => pasteAtEnd(e, setRawC)} onChange={(e) => setRawC(e.target.value)} />
        <p role="status">
          {two.kept.length} of {CODERS} coders in.
          {coders.unreadable > 0 && ` ${coders.unreadable} can’t be read: ask for them again.`}
          {coders.codes.length > right.length && " One came from an older link and can’t be used."} {two.problems.join(" ")}
        </p>
        {agreement.differ.length > 0 && (
          <>
            <h3>They differed on {agreement.differ.length}</h3>
            <p>Read each message out and let the two of them settle it. Don’t say whether it came first or second. Leave it empty if they can’t agree, and it counts as no.</p>
            <ol className="score-list">
              {agreement.differ.map(({ id, on }) => {
                const m = key.find((k) => k.id === id)!;
                return (
                  <li key={id}>
                    <p className="reply reply-shown keep-lines">{m.text}</p>
                    {on.includes("T") && <YesNo name={`${id}-T`} label="Does it say what they tried or thought?" value={mine[id]?.T} onChange={(v) => settle(id, "T", v)} />}
                    {on.includes("match") && <><p className="small">They told us: {m.thought}</p><YesNo name={`${id}-match`} label="Would a friend learn that from it?" value={mine[id]?.match} onChange={(v) => settle(id, "match", v)} /></>}
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>

      <section className="desk-step">
        <h2>5. Results</h2>
        {people.kept.length > 0 ? (
          <>
            <AttemptTable results={results} />
            <CopyButton text={JSON.stringify(results, null, 2)} disabled={!closed} label="Copy the results file" done="Copied. It holds counts only. Save it as src/data/attempts.json after 7 pm." />
            <CopyButton text={JSON.stringify(toPublishPairs(staying), null, 2)} disabled={!closed || !toPublishPairs(staying).length} label="Copy the messages for the site" done="Copied. Read every message first and remove any personal detail. Then save it as src/data/attempt-messages.json after 7 pm." />
            <CopyButton text={JSON.stringify({ attempts: staying, coders: two.kept, settled: mine }, null, 2)} disabled={false} label="Copy the full record" done="Copied. Keep this private." />
          </>
        ) : <p>They appear once the first code arrives.</p>}
      </section>
    </div>
  );
}

/** A code always goes on its own line at the end. Pasted into the middle of another, it would break both. */
function pasteAtEnd(e: React.ClipboardEvent<HTMLTextAreaElement>, set: (next: (old: string) => string) => void) {
  const text = e.clipboardData.getData("text");
  if (!/UNASKED[01]\./.test(text)) return;
  e.preventDefault();
  set((old) => (old.trim() ? `${old.trimEnd()}\n${text.trim()}\n` : `${text.trim()}\n`));
}

function YesNo({ name, label, value, onChange }: { name: string; label: string; value: boolean | undefined; onChange: (v: boolean) => void }) {
  return (
    <fieldset className="modes">
      <legend className="small">{label}</legend>
      {([[true, "Yes"], [false, "No"]] as const).map(([v, text]) => (
        <label key={text}><input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} /><span>{text}</span></label>
      ))}
    </fieldset>
  );
}
