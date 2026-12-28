"use client";

import { useSyncExternalStore } from "react";
import { parseHelperHash } from "@/lib/helperLink";
import { LessonPage } from "./LessonPage";

const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export function HelperView() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  const target = parseHelperHash(hash);
  return (
    <div className="desk">
      <LessonPage lit={target?.step ?? null} />
      <div className="chat">
        <h1>{target ? `Someone asked you about step ${target.step}` : "Someone asked you for help"}</h1>
        <p>Their question is in the message they sent you. This page only knows which step to show.</p>
        <h2>Before you explain</h2>
        <ul className="tips">
          <li>Read what they tried. It tells you more than their answer does.</li>
          <li>Ask one question about that, and wait for the reply.</li>
          <li>Give a hint for this step only.</li>
        </ul>
        <p className="small">These tips are our suggestions, not a tested method.</p>
      </div>
    </div>
  );
}
