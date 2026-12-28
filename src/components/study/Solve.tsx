"use client";

import { useEffect, useRef, useState } from "react";
import { jacket } from "@/lib/lesson";
import { isRight, readAnswer, type AttemptCode, type SendChoice } from "@/lib/study/attempt";
import { shuffled } from "@/lib/study/codes";
import { useTabState } from "@/lib/tabState";
import { Ask } from "../Ask";
import { Consent, SendCode, useHash, useSaved } from "./shared";

type Progress = Partial<Omit<AttemptCode, "kind" | "id" | "right">> & { id: string | null; agreed: boolean };
const start: Progress = { id: null, agreed: false };
const isText = (v: unknown): v is string => typeof v === "string";
interface Final { send: SendChoice | null; why: string }
const isFinal = (v: unknown): v is Final => typeof v === "object" && v !== null && typeof (v as Final).why === "string" && [null, "first", "second", "neither"].includes((v as Final).send);

export function Solve() {
  return useHash() ? <Session /> : null;
}

function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => (b % 36).toString(36)).join("");
}

/** Each answer unlocks the next step. Nobody can go back, so a first message can't be improved later. */
function Session() {
  const [p, setP] = useSaved<Progress>("unasked-attempt", start);
  const add = (more: Partial<Progress>) => setP((old) => ({ ...old, ...more }));

  if (!p.agreed || !p.id) {
    return (
      <Consent minutes={5} onAgree={() => add({ agreed: true, id: newId() })}>
        <p>You’ll try one short maths problem. If you get stuck, you’ll write a message asking a friend for help. We’re testing the messages, not you. Please don’t look it up or ask anyone.</p>
      </Consent>
    );
  }
  const other = <SomeoneElse onStart={() => setP((old) => ({ ...start, earlier: (old.earlier ?? 0) + (old.answer === undefined ? 0 : 1) }))} />;
  if (p.answer === undefined) return <Problem key="answer" id={p.id} onDone={(answer) => add({ answer })}>{other}</Problem>;
  const right = isRight(p.answer);
  const code: AttemptCode = {
    kind: "attempt", id: p.id, answer: p.answer, right,
    first: p.first ?? "", thought: p.thought ?? "", second: p.second ?? "", send: p.send ?? null, why: p.why ?? "", ...(p.earlier ? { earlier: p.earlier } : {}),
  };
  if (right) return <SendCode heading="That’s right. Now send us your code" code={code}>{other}</SendCode>;
  if (p.first === undefined) {
    return (
      <Write key="first" saveAs={`unasked-attempt-${p.id}-first`} other={other} heading={p.answer ? "That’s not it" : "That’s fine"} label="Write the message you’d really send them." button="That’s what I’d send" onDone={(first) => add({ first })}>
        <p>You’re going to text a friend for help with it. They know the problem.</p>
      </Write>
    );
  }
  if (p.thought === undefined) {
    return (
      <Write key="thought" saveAs={`unasked-attempt-${p.id}-thought`} other={other} heading="Now tell us, not your friend" label={p.answer ? "What did you do or think to get your answer?" : "What did you try or think, even if it went nowhere?"} button="Next" onDone={(thought) => add({ thought })}>
        <p>Your friend won’t see this. Be as exact as you can. “I guessed” is a fine answer if it’s true.</p>
      </Write>
    );
  }
  if (p.second === undefined) {
    return (
      <div className="study" key="second">
        <div className="card">
          <Heading>Write to your friend again, with this</Heading>
          <p>Here are some steps for the problem. Imagine you’re still stuck where you were. Use this page to write the message again. You can change any of it.</p>
        </div>
        <Ask examples={false} saveAs={`unasked-attempt-${p.id}-editor`} onDone={(second) => add({ second: second.trim() })} />
        {other}
      </div>
    );
  }
  if (!p.send) return <Choose key="choose" id={p.id} first={p.first} second={p.second} onDone={(send, why) => add({ send, why })}>{other}</Choose>;
  return <SendCode heading="Thank you. Now send us your code" code={code}>{other}</SendCode>;
}

function Heading({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo({ top: 0 }); ref.current?.focus({ preventScroll: true }); }, []);
  return <h1 ref={ref} tabIndex={-1}>{children}</h1>;
}

/** One phone, one person at a time. Asks first, because it removes what is saved here. */
function SomeoneElse({ onStart }: { onStart: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className="quiet" onClick={() => setAsking(true)}>Someone else on this phone? Start again</button>;
  return (
    <div className="notice">
      <p><strong>Only for a different person.</strong> If you’ve already answered, please keep going instead. Starting again removes the answers saved on this phone, so send the last person’s code first.</p>
      <div className="actions">
        <button type="button" className="go" onClick={onStart}>Remove them and start again</button>
        <button type="button" className="quiet" onClick={() => setAsking(false)}>Keep going</button>
      </div>
    </div>
  );
}

function Problem({ id, children, onDone }: { id: string; children: React.ReactNode; onDone: (answer: string) => void }) {
  const [text, setText] = useTabState(`unasked-attempt-${id}-answer`, "", isText);
  const [sure, setSure] = useState(false);
  const usable = readAnswer(text) !== null;
  return (
    <form className="narrow practice" onSubmit={(e) => { e.preventDefault(); if (usable) onDone(text.trim()); }}>
      <Heading>Try this on your own</Heading>
      <p className="problem">{jacket.problem}</p>
      <label htmlFor="answer">Your answer, in dollars</label>
      <input id="answer" className="answer" inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />
      {text.trim() !== "" && !usable && <p className="small">Just one number, please.</p>}
      <div className="actions">
        <button type="submit" className="go" disabled={!usable}>That’s my answer</button>
        {sure
          ? <button type="button" className="go go-second" onClick={() => onDone("")}>Yes, move on without an answer</button>
          : <button type="button" className="quiet" onClick={() => setSure(true)}>I don’t know</button>}
      </div>
      {sure && <p role="status">Have a guess if you can. If you really can’t, that’s useful to us too.</p>}
      {children}
    </form>
  );
}

function Write({ heading, label, button, saveAs, other, children, onDone }: { heading: string; label: string; button: string; saveAs: string; other: React.ReactNode; children: React.ReactNode; onDone: (text: string) => void }) {
  const [text, setText] = useTabState(saveAs, "", isText);
  return (
    <form className="narrow practice" onSubmit={(e) => { e.preventDefault(); if (text.trim()) onDone(text.trim()); }}>
      <Heading>{heading}</Heading>
      <p className="problem">{jacket.problem}</p>
      {children}
      <label htmlFor="words">{label}</label>
      <textarea id="words" className="bubble bubble-edit" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
      <button type="submit" className="go" disabled={!text.trim()}>{button}</button>
      {other}
    </form>
  );
}

function Choose({ id: person, first, second, children, onDone }: { id: string; first: string; second: string; children: React.ReactNode; onDone: (send: SendChoice, why: string) => void }) {
  const [{ send, why }, setFinal] = useTabState<Final>(`unasked-attempt-${person}-final`, { send: null, why: "" }, isFinal);
  const both: [SendChoice, string][] = [["first", first], ["second", second]];
  // Half of people see their first message on top, so its place can't sway the choice.
  const options: [SendChoice, string][] = [...shuffled(both, person), ["neither", "Neither of them"]];
  return (
    <form className="narrow practice" onSubmit={(e) => { e.preventDefault(); if (send) onDone(send, why.trim()); }}>
      <Heading>Which one would you really send?</Heading>
      <fieldset className="point">
        <legend className="sr-only">Which one would you really send?</legend>
        {options.map(([id, text]) => (
          <label key={id} className="step">
            <input type="radio" name="send" checked={send === id} onChange={() => setFinal({ send: id, why })} />
            <span className="step-text keep-lines">{text}</span>
          </label>
        ))}
      </fieldset>
      <label htmlFor="why">Why? (You can leave this empty)</label>
      <textarea id="why" rows={2} value={why} onChange={(e) => setFinal({ send, why: e.target.value })} />
      <button type="submit" className="go" disabled={!send}>Finish</button>
      {children}
    </form>
  );
}
