"use client";

import Link from "next/link";
import { useState } from "react";
import { cards, type CardId } from "@/lib/study/cards";
import type { PublishedMessage } from "@/lib/study/published";
import { jacket } from "@/lib/lesson";

/** Lets a visitor read the pilot's real messages and compare themselves with its real readers. */
export function ReadReal({ messages }: { messages: PublishedMessage[] }) {
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<(CardId | "unsure")[]>([]);
  const m = messages[at];
  const right = picks.filter((p, i) => p === messages[i]!.card).length;

  if (!m) {
    return (
      <div className="narrow practice">
        <h1>You worked out {right} of {messages.length}</h1>
        <p>The volunteers had a harder job. They wrote a question first and never saw the list of thoughts.</p>
        <Link className="go" href="/about#stranger-test">See how the two methods compared</Link>
      </div>
    );
  }
  const pick = picks[at];
  return (
    <div className="narrow practice">
      <h1>What was this person told to think?</h1>
      <p>Volunteers wrote these messages in our test, playing a student who was stuck. Message {at + 1} of {messages.length}.</p>
      <p className="problem">{jacket.problem}</p>
      <blockquote className="bubble bubble-read">{m.text}</blockquote>
      {pick === undefined ? (
        <div className="replies">
          {cards.map((c) => <button key={c.id} type="button" className="reply" onClick={() => setPicks([...picks, c.id])}>{c.scenario}</button>)}
          <button type="button" className="reply reply-plain" onClick={() => setPicks([...picks, "unsure"])}>I can’t tell</button>
        </div>
      ) : (
        <div role="status" className="after">
          <h2>{pick === m.card ? "Yes, that was the card" : "The card said something else"}</h2>
          <p className="scrap">{cards.find((c) => c.id === m.card)!.scenario}</p>
          <p>{m.hits} of 3 volunteer readers asked about that thought. It was written with {m.method === "U" ? "Unasked" : "the plain form"}.</p>
          <button type="button" className="go" onClick={() => { setAt(at + 1); window.scrollTo({ top: 0 }); }}>{at + 1 === messages.length ? "See my total" : "Next message"}</button>
        </div>
      )}
    </div>
  );
}
