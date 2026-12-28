"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { garden, type Side } from "@/lib/garden";
import { Garden } from "./Garden";
import styles from "./AskBoth.module.css";

const questions = [
  { id: "answer", text: "What answer did you get?", ari: "16", bea: "16" },
  { id: "working", text: "Show me your calculation.", ari: "4 × 4 = 16", bea: "4 × 4 = 16" },
  { id: "meaning", text: "What did you count?", ari: "Four sides, each 4 metres long.", bea: "Four rows of four 1 m² tiles." },
] as const;

const hints = [
  { id: "unit", text: "Which unit goes with a length?", feedback: "That assumes Bea measured the edge. Ari could use that question." },
  { id: "edge", text: "Would fencing trace the edge or cover the ground?", feedback: "That asks Bea what the fence measures." },
] as const;

function Messages({ ari, bea }: { ari: string; bea: string }) {
  return (
    <div className={styles.pair}>
      <figure><figcaption>Ari</figcaption><blockquote>{ari}</blockquote></figure>
      <figure><figcaption>Bea</figcaption><blockquote>{bea}</blockquote></figure>
    </div>
  );
}

export function AskBoth() {
  const heading = useRef<HTMLHeadingElement>(null);
  const [probe, setProbe] = useState<typeof questions[number]["id"] | null>(null);
  const [side, setSide] = useState<Side>(4);
  const [reply, setReply] = useState<typeof hints[number]["id"] | null>(null);
  const [announcement, announce] = useState("");
  const current = questions.find(q => q.id === probe);
  const hint = hints.find(h => h.id === reply);

  function ask(next: typeof probe) {
    if (next === probe) return;
    setProbe(next);
    setSide(4);
    setReply(null);
    if (!next) {
      heading.current?.focus();
      announce("Ready to ask again.");
    } else if (next === "meaning") {
      announce("Ari counted sides. Bea counted tiles. Try changing the garden size.");
    } else {
      announce(next === "answer" ? "Both answered 16." : "Both multiplied four by four.");
    }
  }

  function resize(next: Side) {
    setSide(next);
    const { fence, ground } = garden(next);
    announce(`Ari counted ${fence} metres of fence. Bea counted ${ground} square metres of ground.`);
  }

  return (
    <div className={`narrow practice ${styles.scene}`}>
      <div className="page page-compact">
        <p className="problem">A square garden is 4 m on each side. How much fencing goes around it?</p>
      </div>
      <figure className="bubble-wrap">
        <figcaption>Ari and Bea both sent this. <span>Two examples we wrote.</span></figcaption>
        <blockquote className="bubble">I got 16. Did I do it right?</blockquote>
      </figure>
      <h1 ref={heading} tabIndex={-1}>What would you ask them both?</h1>
      <div className={styles.options}>
        {questions.map(q => (
          <button type="button" key={q.id} aria-pressed={probe === q.id} onClick={() => ask(q.id)}>{q.text}</button>
        ))}
      </div>
      <span role="status" className="sr-only">{announcement}</span>
      {current && (
        <>
          <Messages ari={current.ari} bea={current.bea} />
          {probe !== "meaning" ? <p>Both still fit. Ask what a number means.</p> : (
            <>
              <section className={styles.experiment}>
                <h2>Would they still agree?</h2>
                <p>Try a different garden</p>
                <div role="group" aria-label="Length of each side" className={styles.sizes}>
                  {([3, 4, 5] as const).map(n => (
                    <button key={n} type="button" aria-pressed={side === n} onClick={() => resize(n)}>{n} m</button>
                  ))}
                </div>
                <Garden side={side} />
              </section>
              <h2>Which reply would help Bea first?</h2>
              <div className={styles.options}>
                {hints.map(h => (
                  <button type="button" key={h.id} aria-pressed={reply === h.id}
                    onClick={() => { setReply(h.id); announce(h.feedback); }}>{h.text}</button>
                ))}
              </div>
              {hint && (
                <>
                  <p>{hint.feedback}</p>
                  <h2>Back at the original garden</h2>
                  <p>Here’s how they could ask for help in one text.</p>
                  <Messages ari="I counted four sides. Should my answer be in metres?"
                    bea="I counted squares inside. Is that what the fence measures?" />
                </>
              )}
              <Link className="go" href="/ask">Write my own question</Link>
            </>
          )}
          <button type="button" className="quiet" onClick={() => ask(null)}>Start again</button>
        </>
      )}
    </div>
  );
}
