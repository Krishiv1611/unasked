"use client";

import Link from "next/link";
import { useState } from "react";
import { jacket } from "@/lib/lesson";
import type { RealPair } from "@/lib/study/attemptMessages";

type Answer = "unsure" | "knew" | "right" | "wrong";

/** Each person's messages take turns, so half are shown first and half are the ones written with Unasked. */
const kindOf = (i: number): "first" | "second" => (i % 2 === 0 ? "first" : "second");

/** Lets a visitor read what really stuck people wrote, and find out whether they understood. */
export function CanYouTell({ pairs }: { pairs: RealPair[] }) {
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [at, setAt] = useState(0);
  const pair = pairs[at];
  const answer = answers[at];
  const say = (a: Answer) => setAnswers([...answers.slice(0, at), a]);

  if (!pair) {
    const score = (kind: "first" | "second") => {
      const all = answers.filter((_, i) => kindOf(i) === kind);
      return `${all.filter((a) => a === "right").length} of ${all.length}`;
    };
    return (
      <div className="narrow practice">
        <h1>How you did</h1>
        <p><strong>In their own words: you could tell {score("first")}.</strong></p>
        <p><strong>With Unasked: {score("second")}.</strong></p>
        <p>That’s only you, and only a few messages, so it doesn’t show which kind is clearer.</p>
        <Link className="go" href="/about#real-attempts">See what we found</Link>
      </div>
    );
  }

  const kind = kindOf(at);
  const other = kind === "first" ? pair.second : pair.first;
  return (
    <div className="narrow practice">
      <h1>Can you tell what they were thinking?</h1>
      <p>Real people got this problem wrong and wrote these. We show everyone who wrote both messages, without names. The spelling is theirs. One word was left out. Message {at + 1} of {pairs.length}.</p>
      <p className="problem">{jacket.problem}</p>
      <blockquote className="bubble bubble-read">{pair[kind]}</blockquote>
      {answer === undefined ? (
        <div className="replies">
          <button type="button" className="reply" onClick={() => say("knew")}>I know what they did</button>
          <button type="button" className="reply reply-plain" onClick={() => say("unsure")}>I can’t tell yet</button>
        </div>
      ) : (
        <div role="status" className="after">
          <div className="page page-compact">
            <strong>What they told us they were thinking</strong>
            <p className="attempt keep-lines">{pair.thought}</p>
          </div>
          {answer === "knew" ? (
            <>
              <h2>Were you right?</h2>
              <div className="actions">
                <button type="button" className="go" onClick={() => say("right")}>Yes</button>
                <button type="button" className="go go-second" onClick={() => say("wrong")}>No</button>
              </div>
            </>
          ) : (
            <>
              <p>{kind === "first" ? "You read the message in their own words. This is what they wrote with Unasked:" : "You read the message they wrote with Unasked. This is what they wrote first, in their own words:"}</p>
              <blockquote className="bubble bubble-read">{other}</blockquote>
              <button type="button" className="go" onClick={() => { setAt(at + 1); window.scrollTo({ top: 0 }); }}>{at + 1 === pairs.length ? "See how you did" : "Next message"}</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
