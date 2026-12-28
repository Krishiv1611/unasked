"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { copyText } from "@/lib/copy";

const never = () => () => {};
/** Phones can hand text straight to a chat app. Most desktop browsers can't. */
const useCanShare = () => useSyncExternalStore(never, () => typeof navigator.share === "function", () => false);

/** Copies exactly `text`. If the browser refuses, shows it selected so it can be copied by hand. */
export function CopyButton({ text, disabled, onCopied, label = "Copy my question", done = "Copied. Paste it wherever you were going to ask.", share = false }: {
  text: string; disabled: boolean; onCopied?: () => void; label?: string; done?: string; share?: boolean;
}) {
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const canShare = useCanShare();
  const manual = useRef<HTMLTextAreaElement>(null);
  // A result only counts for the words it was about.
  const current = result?.text === text ? result : null;

  useEffect(() => {
    if (current && !current.ok) {
      manual.current?.focus();
      manual.current?.select();
    }
  }, [current]);

  return (
    <div className="copy">
      <button
        type="button"
        className="go"
        disabled={disabled}
        onClick={async () => {
          const ok = await copyText(text);
          setResult({ ok, text });
          if (ok) onCopied?.();
        }}
      >
        {label}
      </button>
      {share && canShare && (
        // Closing the share sheet rejects the promise. That's a choice, not an error.
        <button type="button" className="go go-second" disabled={disabled} onClick={() => { navigator.share({ text }).catch(() => {}); }}>Send it to someone</button>
      )}
      <p role="status" className="small">
        {current?.ok && done}
        {current && !current.ok && "Your browser blocked copying. The words are selected below, so you can copy them yourself."}
      </p>
      {current && !current.ok && (
        <textarea ref={manual} readOnly value={text} rows={7} aria-label="Selected and ready to copy" />
      )}
    </div>
  );
}
