"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cases, type Case } from "@/lib/cases";
import { draftFrom, hasWork, isDraft } from "@/lib/draft";
import { otherExamples } from "@/lib/lesson";
import { openings } from "@/lib/openings";
import { readTab, writeTab } from "@/lib/tabState";
import { LessonPage } from "./LessonPage";
import { Picture } from "./Picture";
import { RealOpeningsLine } from "./RealOpenings";

type First = 0 | 1 | "unsure";
type Stage = "guess" | "both" | "sentence";

const firstResponse: Record<"picked" | "unsure", string> = {
  picked: "That fits one of them.",
  unsure: "There’s a reason it’s hard to tell.",
};

export function Opening() {
  const [at, setAt] = useState(0);
  const [seenFlip, setSeenFlip] = useState(false);
  const choose = (i: number) => {
    setAt(i);
    window.scrollTo({ top: 0 });
  };
  return (
    <>
      <div className="tabs" role="group" aria-label="Subject">
        {cases.map((c, i) => <button key={c.id} type="button" aria-pressed={i === at} onClick={() => choose(i)}>{c.tab}</button>)}
      </div>
      <Round key={at} item={cases[at]!} at={at} seenFlip={seenFlip} onFlip={() => setSeenFlip(true)} onCase={choose} />
    </>
  );
}

/** Someone who was just reading the Python or physics case shouldn't land on the jacket. Their own draft always stays. */
function carry(item: Case) {
  const saved = (readTab("unasked-ask") as { draft?: unknown } | null)?.draft;
  if (item.id === "jacket" || (isDraft(saved) && hasWork(saved, cases.map((c) => c.problem)))) return;
  writeTab("unasked-ask", { draft: draftFrom(item.problem, item.lines.map((l) => l.text)), previous: null });
}

/** One case from start to finish. */
function Round({ item, at, seenFlip, onFlip, onCase }: { item: Case; at: number; seenFlip: boolean; onFlip: () => void; onCase: (i: number) => void }) {
  const pair = item.students;
  const [stage, setStage] = useState<Stage>("guess");
  const [first, setFirst] = useState<First | null>(null);
  const [who, setWho] = useState<0 | 1>(0);
  const [reply, setReply] = useState<0 | 1 | null>(null);
  const [swapped, setSwapped] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (stage === "guess") return;
    heading.current?.focus({ preventScroll: true });
    bringIntoView(section.current);
  }, [stage]);

  // On a short phone screen the swap button sits below the message, so bring the message back.
  useEffect(() => {
    if (swapped) bringIntoView(section.current);
  }, [who, swapped]);

  const guess = (g: First) => {
    setFirst(g);
    setStage("both");
  };
  const swap = () => {
    setWho((w) => (w === 0 ? 1 : 0));
    setSwapped(true);
    onFlip();
  };
  const restart = () => {
    setStage("guess");
    setFirst(null);
    setWho(0);
    setReply(null);
    setSwapped(false);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="desk">
      <LessonPage lit={item.lit} lesson={{ problem: item.problem, steps: item.lines, lastLine: item.lastLine, code: item.code }} />

      <div className="chat">
        {stage !== "sentence" && (
          <section aria-labelledby="ask-reply">
            <Bubble>{item.message}</Bubble>
            <h1 id="ask-reply" className="prompt">You’re their classmate. What do you write back?</h1>
            <div className="replies">
              {pair.map((e, i) => (
                <button
                  key={e.id}
                  type="button"
                  className="reply"
                  disabled={stage !== "guess"}
                  data-chosen={first === i || undefined}
                  onClick={() => guess(i as 0 | 1)}
                >
                  {e.reply}
                </button>
              ))}
              <button
                type="button"
                className="reply reply-plain"
                disabled={stage !== "guess"}
                data-chosen={first === "unsure" || undefined}
                onClick={() => guess("unsure")}
              >
                I can’t tell yet
              </button>
            </div>
          </section>
        )}

        {stage === "both" && (
          <section ref={section} aria-labelledby="both">
            <h2 id="both" ref={heading} tabIndex={-1}>
              {firstResponse[first === "unsure" ? "unsure" : "picked"]} Two students sent you exactly that.
            </h2>
            <div className="scraps">
              {pair.map((e) => (
                <div key={e.id} className="mind"><p className="scrap">{e.working}</p><Picture id={e.id} caption={e.pictured} /></div>
              ))}
            </div>
            <p>Same answer, same step, same request. What did each student try?</p>
            <button type="button" className="go" onClick={() => setStage("sentence")}>Add the missing sentence</button>
          </section>
        )}

        {stage === "sentence" && (
          <section ref={section} aria-labelledby="which">
            <Bubble>
              {item.message}{" "}<br />
              <mark key={who} className="missing">{pair[who].texted}</mark>
            </Bubble>
            <div className="spot" data-who={who}>
              {pair.map((e, i) => (
                <div key={e.id} className="mind" data-active={i === who} aria-hidden={i !== who}><Picture id={e.id} caption={e.pictured} /></div>
              ))}
            </div>
            <h1 id="which" ref={heading} tabIndex={-1} className="prompt">
              {reply === null ? "Which reply helps this student?" : "One sentence decides which reply helps."}
            </h1>
            <div className="replies">
              {pair.map((e, i) => {
                const state = reply === null ? undefined : i === who ? "helps" : "not";
                return (
                  <button key={e.id} type="button" className="reply" data-state={state} aria-pressed={reply === i}
                    onClick={() => setReply(i as 0 | 1)}>
                    <span>{e.reply}</span>
                    {state && <span className="verdict">{state === "helps" ? e.helps : e.not}</span>}
                  </button>
                );
              })}
            </div>
            <p className="sr-only" role="status">
              {reply === null ? "" : `Reply ${who + 1} helps this student. ${pair[who].helps}`}
            </p>

            {reply !== null && (
              <div className="after">
                <div className="actions">
                  {swapped && <Link className="go" href="/ask" onClick={() => carry(item)}>Now I’m the one who’s stuck</Link>}
                  <button type="button" className={swapped ? "quiet" : "go"} onClick={swap}>
                    {swapped && who === 1 ? "Swap it back" : "Swap that one sentence"}
                  </button>
                </div>
                {swapped && (
                  <>
                    <p>Even “can i get a hint?” stayed the same. Saying what you tried gives your friend a place to start.</p>
                    <RealOpeningsLine data={openings} />
                    <Link href="/try">Play it with a friend: can they tell what you were thinking?</Link>
                    <p><Link href="/try/both">Ask both classmates on your own</Link></p>
                  </>
                )}
              </div>
            )}

            {(swapped || seenFlip) && (
              <nav className="subjects" aria-label="Same thing, other subjects">
                <p><strong>It isn’t only one subject.</strong> Same trick, different thoughts:</p>
                {cases.map((c, i) => i !== at && <button key={c.id} type="button" className="go go-second" onClick={() => onCase(i)}>See it in {c.tab.toLowerCase()}</button>)}
              </nav>
            )}

            {swapped && item.id === "jacket" && (
              <details className="more">
                <summary>Four more wrong answers we wrote for this problem</summary>
                <ul>
                  {otherExamples.map((e) => (
                    <li key={e.id}>
                      <p className="scrap">{e.working}</p>
                      <p><mark>{e.texted}</mark></p>
                      <p className="reply reply-shown">{e.reply}</p>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <button type="button" className="quiet" onClick={restart}>Start again</button>
          </section>
        )}
      </div>
    </div>
  );
}

/** Scrolls only when the top of the element is off screen. */
function bringIntoView(el: HTMLElement | null) {
  if (!el) return;
  const { top } = el.getBoundingClientRect();
  if (top >= 0 && top < window.innerHeight * 0.4) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
}

function Bubble({ children }: { children: React.ReactNode }) {
  return (
    <figure className="bubble-wrap">
      <figcaption>A classmate <span>(our example)</span></figcaption>
      <blockquote className="bubble">{children}</blockquote>
    </figure>
  );
}
