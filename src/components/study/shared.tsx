"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { jacket } from "@/lib/lesson";
import { encode, type Code } from "@/lib/study/codes";
import { CopyButton } from "../CopyButton";

const onHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

/** Null until the page is running in a browser. */
export function useHash(): URLSearchParams | null {
  const hash = useSyncExternalStore<string | null>(onHash, () => window.location.hash.slice(1), () => null);
  return hash === null ? null : new URLSearchParams(hash);
}

/** Keeps progress on this device, so a reload doesn't lose someone's answers. */
export function useSaved<T>(key: string, initial: T): [T, (next: T | ((old: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = window.localStorage.getItem(key);
      return saved ? (JSON.parse(saved) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private browsing can refuse storage. The page still works until it is closed.
    }
  }, [key, value]);
  // Two tabs with the same link must stay one person, and an old tab must not overwrite a newer one.
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key !== key || e.newValue === null) return;
      try {
        setValue(JSON.parse(e.newValue) as T);
      } catch {
        // Not ours. Leave this tab as it is.
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);
  return [value, setValue];
}

export function JacketSteps() {
  return (
    <div className="page">
      <p className="problem">{jacket.problem}</p>
      <ol className="steps">
        {jacket.steps.map((s) => (
          <li key={s.n} className="step"><span className="step-n">{s.n}</span><span className="step-text">{s.text}</span></li>
        ))}
      </ol>
    </div>
  );
}

export function Consent({ minutes, children, onAgree }: { minutes: number; children: React.ReactNode; onAgree: () => void }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="narrow">
      <h1>Help us test some messages</h1>
      <p>It takes about {minutes} minutes. Please do it alone, in one go.</p>
      {children}
      <ul className="tips">
        <li>We ask for no name, email or other personal details. Please don’t type any.</li>
        <li>Your progress is saved on this phone if your browser allows it. The code you send back contains your responses. Other volunteers may read them and we may publish them without your name.</li>
        <li>You can stop at any time. To take your answers back, tell the person who sent you this before 7 pm on 28 December (India time).</li>
      </ul>
      <label className="toggle">
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        <span>I’m 18 or older, outside the team, haven’t seen this project or taken another role in this test, and agree to take part.</span>
      </label>
      <button type="button" className="go" disabled={!ok} onClick={onAgree}>Start</button>
    </div>
  );
}

/** The last screen: one code to send back by hand. */
export function SendCode({ code, heading, children }: { code: Code; heading: string; children?: React.ReactNode }) {
  const text = useEncoded(code);
  return (
    <div className="narrow">
      <h1>{heading}</h1>
      <p><strong>One last step.</strong> Your answers are only on this device. Copy this code and send it to the person who asked you to take part. Without it, we have nothing from you.</p>
      <CopyButton text={text ?? ""} disabled={!text} label="Copy my answers" done="Copied. Now paste it into your chat and send it." />
      {text && <textarea readOnly rows={5} value={text} aria-label="Your answers as a code" onFocus={(e) => e.target.select()} />}
      {children}
    </div>
  );
}

export function useEncoded(code: Code | null): string | null {
  const source = code ? JSON.stringify(code) : null;
  const [result, setResult] = useState<{ source: string; text: string } | null>(null);
  useEffect(() => {
    if (!source) return;
    let live = true;
    encode(JSON.parse(source) as Code).then((text) => { if (live) setResult({ source, text }); });
    return () => { live = false; };
  }, [source]);
  return result && result.source === source ? result.text : null;
}

export function BadLink({ children }: { children: React.ReactNode }) {
  return <div className="narrow"><h1>This link isn’t complete</h1><p>{children}</p></div>;
}
