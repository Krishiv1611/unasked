"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bag } from "@/lib/lesson";
import { canCheck, checkParts } from "@/lib/parts";
import { useTabState } from "@/lib/tabState";
import { WordCheck } from "./WordCheck";

const isText = (v: unknown): v is string => typeof v === "string";

export function LastTry() {
  const [text, setText] = useTabState("unasked-alone", "", isText);
  const [checked, setChecked] = useState<string | null>(null);
  const [turn, setTurn] = useState<"write" | "friend" | "compare">("write");
  const [reply, setReply] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const parts = checked === null ? null : checkParts(checked, [bag.problem]);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [turn]);

  function revise() {
    setTurn("write");
    setReply("");
    setChecked(null);
  }

  if (turn !== "write") {
    const reading = turn === "friend";
    return (
      <div className="narrow practice">
        <h1 ref={heading} tabIndex={-1}>{reading ? "Your turn, classmate" : "Did the question fit?"}</h1>
        <p className="problem">{bag.problem}</p>
        <figure className="bubble-wrap">
          <figcaption>The message</figcaption>
          <blockquote className="bubble bubble-read">{text}</blockquote>
        </figure>
        {reading ? (
          <form onSubmit={(e) => { e.preventDefault(); if (reply.trim()) setTurn("compare"); }}>
            <label htmlFor="friend-reply">What’s the first question you’d ask back?</label>
            <textarea id="friend-reply" value={reply} rows={3} onChange={(e) => setReply(e.target.value)} />
            <button type="submit" className="go" disabled={!reply.trim()}>Reveal what they tried</button>
            <button type="button" className="quiet" onClick={revise}>Go back to writing</button>
          </form>
        ) : (
          <>
            <figure className="bubble-wrap">
              <figcaption>Your friend’s first question</figcaption>
              <blockquote className="reply bubble-read">{reply}</blockquote>
            </figure>
            <div className="page page-compact">
              <strong>The part your friend couldn’t see</strong>
              <p className="attempt">{bag.attempt}</p>
            </div>
            <p>Read both messages together. Did the question get you thinking about which weight the 20% came from? If it missed, change one sentence and try again.</p>
            <div className="actions">
              <button type="button" className="go" onClick={revise}>Revise my message</button>
              <button type="button" className="quiet" onClick={() => { setText(""); revise(); }}>Clear both messages</button>
            </div>
            <Link href="/about#real-attempts">How we test whether a message helps</Link>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="narrow practice">
      <h1 ref={heading} tabIndex={-1}>Can a friend tell where you got stuck?</h1>
      <div className="page page-compact">
        <p className="problem">{bag.problem}</p>
        <p className="attempt">{bag.attempt}</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); setChecked(text); }}>
        <label htmlFor="last">Text a friend and ask for a hint.</label>
        <textarea id="last" className="bubble bubble-edit" rows={5} value={text} onChange={(e) => setText(e.target.value)} />
        <p id="pass-note" className="small">With a friend? Keep your attempt hidden until you pass the phone. They’ll see just the problem and your message. Practising alone? Try the word check.</p>
        <div className="actions">
          <button type="button" className="go" aria-describedby="pass-note" disabled={!text.trim()} onClick={() => setTurn("friend")}>Pass to a friend</button>
          <button type="submit" className="go go-second" disabled={!text.trim()}>Check my question</button>
        </div>
      </form>
      <div role="status">
        {parts && (
          <>
            <h2>{checked === text ? "Clues in your wording" : "Earlier draft · check again after editing"}</h2>
            <WordCheck parts={parts} english={canCheck(checked ?? "")} />
            <p>A tick only means the words are there. Could your friend tell what you did with the 600 g?</p>
          </>
        )}
      </div>
      <p><Link href="/ask">Make a question about something of your own</Link></p>
      <p><Link href="/try">Play the two-person game</Link></p>
    </div>
  );
}
