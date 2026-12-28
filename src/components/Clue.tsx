"use client";

import { useId, useState } from "react";
import { clueSpans } from "@/lib/clue";
import styles from "./Clue.module.css";

export function CluePicker({
  text,
  selected,
  onSelect,
}: {
  text: string;
  selected: number | null;
  onSelect: (index: number | null) => void;
}): React.JSX.Element | null {
  const labelId = useId();
  const spans = clueSpans(text);
  if (spans.length === 0) return null;

  return (
    <details className={styles.picker}>
      <summary className={styles.summary}>Mark one clue (optional)</summary>
      <div className={styles.panel}>
        <p id={labelId} className={styles.prompt}>Which word or number did you use?</p>
        <div role="group" aria-labelledby={labelId} className={styles.words}>
          {spans.map((span, index) => {
            const word = text.slice(span.start, span.end);
            const active = selected === index;
            return (
              <button
                key={span.start}
                type="button"
                className={styles.word}
                aria-pressed={active}
                aria-label={`${word}, word ${index + 1} of ${spans.length}`}
                onClick={() => onSelect(active ? null : index)}
              >
                {word}
              </button>
            );
          })}
        </div>
        {selected !== null && (
          <button type="button" className="quiet" onClick={() => onSelect(null)}>
            Clear clue
          </button>
        )}
      </div>
    </details>
  );
}

export function ClueReadback({
  text,
  selected,
}: {
  text: string;
  selected: number | null;
}): React.JSX.Element | null {
  const [hidden, setHidden] = useState(false);
  const [status, setStatus] = useState("");
  const spans = clueSpans(text);
  const span = selected === null ? undefined : spans[selected];
  if (!span) return null;

  const before = text.slice(0, span.start);
  const word = text.slice(span.start, span.end);
  const after = text.slice(span.end);

  function toggle() {
    const next = !hidden;
    setHidden(next);
    setStatus(next ? "One word hidden." : "Word restored.");
  }

  return (
    <figure className={`bubble-wrap ${styles.readback}`}>
      <figcaption>The word your friend used</figcaption>
      <blockquote className={`bubble ${styles.quote}`}>
        {before}
        {hidden ? "[…]" : <mark className={styles.mark}>{word}</mark>}
        {after}
      </blockquote>
      <p className={styles.reflect}>Would you still read it the same way?</p>
      <div className={styles.controls}>
        <button type="button" className="quiet" onClick={toggle}>
          {hidden ? "Show the word" : "Read without it"}
        </button>
      </div>
      <span role="status" className="sr-only">{status}</span>
    </figure>
  );
}
