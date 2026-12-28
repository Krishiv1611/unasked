"use client";

import { useState } from "react";
import { checkParts } from "@/lib/parts";

/** One it gets right and two that beat it. A test keeps these labels true. */
export const tricks = [
  { text: "i added a quarter of 60", sees: "clear", note: "Right. That’s an attempt." },
  { text: "knocked 20% off 600. no good", sees: "nothing", note: "Beaten. That’s an attempt too, but it doesn’t know “knocked off”." },
  { text: "i thought about it for ages and got nowhere", sees: "clear", note: "Beaten. It saw “thought”, but this doesn’t say what the thought was." },
] as const;

export function sees(text: string): "clear" | "vague" | "nothing" {
  const p = checkParts(text).find((x) => x.id === "attempt")!;
  return p.found && !p.unsure ? (p.vague ? "vague" : "clear") : "nothing";
}
const says = { clear: "It thinks this says what you tried.", vague: "It thinks you tried, but didn’t say what.", nothing: "It can’t see an attempt here." };

export function FoolIt() {
  const [text, setText] = useState("");
  const known = tricks.find((t) => t.text === text);
  return (
    <div className="page page-compact fool">
      <label htmlFor="fool"><strong>Try to fool it.</strong> Type a text someone might send.</label>
      <input id="fool" className="fool-line" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
      <div className="helps">{tricks.map((t) => <button key={t.text} type="button" className="quiet" onClick={() => setText(t.text)}>{t.text}</button>)}</div>
      <p role="status">{text.trim() && <><strong>{says[sees(text)]}</strong> {known?.note}</>}</p>
    </div>
  );
}
