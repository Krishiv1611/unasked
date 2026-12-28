"use client";

import { useState } from "react";
import { GUESSED, movesFor, numbersIn, sayIt } from "@/lib/findIt";

const OTHER = "other";

/** Three small questions for someone who can't say what they did. They can change every word afterwards. */
export function FindIt({ problem, onFound, onClose }: { problem: string; onFound: (text: string) => void; onClose: () => void }) {
  const numbers = numbersIn(problem);
  const [picked, setPicked] = useState<string[]>([]);
  const [move, setMove] = useState<string | null>(numbers.length ? null : OTHER);
  const [words, setWords] = useState("");
  const [result, setResult] = useState("");
  const said = move === OTHER ? words.trim() : move;

  const pick = (n: string) => {
    setPicked((old) => (old.includes(n) ? old.filter((x) => x !== n) : [...old, n].slice(-2)));
    setMove(null);
  };

  return (
    <div className="find" role="group" aria-label="Help me find it">
      {numbers.length > 0 && (
        <>
          <p><strong>Which numbers did you use?</strong> Tap one or two.</p>
          <div className="chips">{numbers.map((n) => <button key={n} type="button" aria-pressed={picked.includes(n)} onClick={() => pick(n)}>{n}</button>)}</div>
        </>
      )}
      {picked.length > 0 && (
        <>
          <p><strong>What did you do with {picked.length > 1 ? "them" : "it"}?</strong></p>
          <div className="chips chips-long">
            {movesFor(picked).map((m) => <button key={m} type="button" aria-pressed={move === m} onClick={() => setMove(m)}>{m}</button>)}
            <button type="button" aria-pressed={move === OTHER} onClick={() => setMove(OTHER)}>something else</button>
          </div>
        </>
      )}
      {move === OTHER && (
        <>
          <label htmlFor="find-words">What did you do or look at first?</label>
          <input id="find-words" className="fool-line" autoComplete="off" value={words} onChange={(e) => setWords(e.target.value)} />
        </>
      )}
      {said && numbers.length > 0 && (
        <>
          <label htmlFor="find-result">What did you get? You can leave this empty.</label>
          <input id="find-result" className="answer" autoComplete="off" value={result} onChange={(e) => setResult(e.target.value)} />
        </>
      )}
      <div className="actions">
        <button type="button" className="go" disabled={!said} onClick={() => onFound(sayIt(said!, result))}>Put it in my message</button>
        <button type="button" className="quiet" onClick={() => onFound(GUESSED)}>I really did just guess</button>
        <button type="button" className="quiet" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
