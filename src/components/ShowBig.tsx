"use client";

import { useRef } from "react";

/** The message filling the screen, to turn towards someone when saying it out loud is the hard part. */
export function ShowBig({ text, disabled }: { text: string; disabled: boolean }) {
  const card = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="go go-second" disabled={disabled} onClick={() => card.current?.showModal()}>Show it big</button>
      <dialog ref={card} className="big-card" aria-label="Message shown big">
        <p>{text}</p>
        <button type="button" className="go" onClick={() => card.current?.close()}>Close</button>
      </dialog>
    </>
  );
}
