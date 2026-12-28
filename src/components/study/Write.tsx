"use client";

import { useEffect, useRef, useState } from "react";
import { cardById, plainForm, schedule, SECONDS_PER_CARD, WRITERS, type Turn } from "@/lib/study/cards";
import type { WriterCode } from "@/lib/study/codes";
import { useTabState } from "@/lib/tabState";
import { Ask } from "../Ask";
import { BadLink, Consent, JacketSteps, SendCode, useHash, useSaved } from "./shared";

export function Write() {
  const hash = useHash();
  if (!hash) return null;
  const n = Number(hash.get("w"));
  if (!Number.isInteger(n) || n < 1 || n > WRITERS) return <BadLink>Ask the person who sent it for a new one.</BadLink>;
  return <Session key={n} writer={n} />;
}

function Session({ writer }: { writer: number }) {
  const [agreed, setAgreed] = useSaved(`unasked-write-${writer}-ok`, false);
  const [messages, setMessages] = useSaved<WriterCode["messages"]>(`unasked-write-${writer}`, []);
  const turns = schedule[writer]!;
  const turn = turns[messages.length];

  if (!agreed) {
    return (
      <Consent minutes={6} onAgree={() => setAgreed(true)}>
        <p>You’ll play a student who is stuck on a maths problem. Twice, you’ll get a card saying what the student was thinking, and you’ll write their message to a classmate. You don’t need to be good at maths.</p>
      </Consent>
    );
  }
  if (!turn) return <SendCode heading="That’s both messages. Thank you." code={{ kind: "writer", writer, messages }} />;
  const round = (messages.length + 1) as 1 | 2;
  return (
    <Card key={round} turn={turn} round={round} saveAs={`unasked-write-${writer}-${round}`}
      onDone={(text, seconds) => setMessages((m) => [...m, { round, card: turn.card, method: turn.method, text, seconds }])} />
  );
}

function Card({ turn, round, saveAs, onDone }: { turn: Turn; round: 1 | 2; saveAs: string; onDone: (text: string, seconds: number) => void }) {
  const [started, setStarted] = useTabState<number | null>(`${saveAs}-start`, null, isTime);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo({ top: 0 }); heading.current?.focus({ preventScroll: true }); }, []);
  const finish = (text: string) => onDone(text.trim(), Math.round((Date.now() - (started ?? Date.now())) / 1000));

  return (
    <div className="study">
      <div className="card">
        <h1 ref={heading} tabIndex={-1}>Message {round} of 2</h1>
        <p>You are a student. You got this problem wrong, and the steps don’t make sense to you. This is what you were thinking:</p>
        <p className="scrap">{cardById[turn.card].scenario}</p>
        <p>Write to a classmate so they can help. Use your own words, and don’t give the final answer you got.</p>
        {started === null ? (
          <button type="button" className="go" onClick={() => setStarted(Date.now())}>I’ve read it. Start writing</button>
        ) : (
          <Clock since={started} />
        )}
      </div>
      {started !== null && (turn.method === "U" ? <Ask onDone={finish} saveAs={`${saveAs}-U`} /> : <PlainForm onDone={finish} saveAs={`${saveAs}-P`} />)}
    </div>
  );
}

function Clock({ since }: { since: number }) {
  const [left, setLeft] = useState(SECONDS_PER_CARD);
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, SECONDS_PER_CARD - Math.floor((Date.now() - since) / 1000))), 500);
    return () => clearInterval(t);
  }, [since]);
  return (
    <p className="small" role={left === 0 ? "status" : undefined}>
      {left > 0 ? `About ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} left` : "Time’s up. Finish your sentence and use what you have."}
    </p>
  );
}

interface Form { follow: string; tried: string; help: string; edited: string | null }
const emptyForm: Form = { follow: "", tried: "", help: "", edited: null };
const isTime = (v: unknown): v is number | null => v === null || typeof v === "number";
const isForm = (v: unknown): v is Form =>
  typeof v === "object" && v !== null && ["follow", "tried", "help"].every((k) => typeof (v as Record<string, unknown>)[k] === "string") && (typeof (v as Form).edited === "string" || (v as Form).edited === null);

function PlainForm({ onDone, saveAs }: { onDone: (text: string) => void; saveAs: string }) {
  const [v, setV] = useTabState<Form>(saveAs, emptyForm, isForm);
  const edited = v.edited;
  const setEdited = (text: string | null) => setV({ ...v, edited: text });
  const filled = Boolean(v.follow.trim() && v.tried.trim() && v.help.trim());
  const text = edited ?? (filled ? plainForm(v.follow, v.tried, v.help) : "");
  const blank = (key: "follow" | "tried" | "help", label: string) => (
    <>
      <label htmlFor={key}>{label}</label>
      <textarea id={key} rows={2} value={v[key]} onChange={(e) => setV({ ...v, [key]: e.target.value })} />
    </>
  );
  return (
    <div className="ask">
      <div className="build">
        <JacketSteps />
        <div className="fields">
          {blank("follow", "I follow…")}
          {blank("tried", "I tried…")}
          {blank("help", "Could you help me…")}
        </div>
      </div>
      <section className="out" aria-labelledby="mine">
        <h2 id="mine">Your message</h2>
        <textarea className="bubble bubble-edit" rows={6} aria-label="Your message" value={text} disabled={!text && edited === null}
          onChange={(e) => setEdited(e.target.value)} />
        {edited !== null && <button type="button" className="quiet" onClick={() => setEdited(null)}>Drop my edits and rebuild it</button>}
        <button type="button" className="go" disabled={!text.trim()} onClick={() => onDone(text)}>Use this message</button>
      </section>
    </div>
  );
}
