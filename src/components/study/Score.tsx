"use client";

import { useEffect, useState } from "react";
import { labels, labelText, SCORERS, type Label } from "@/lib/study/cards";
import { decode, type ScorePack } from "@/lib/study/codes";
import { BadLink, Consent, SendCode, useHash, useSaved } from "./shared";

export function Score() {
  const hash = useHash();
  const raw = hash?.get("pack") ?? "";
  const [pack, setPack] = useState<{ raw: string; value: ScorePack | null } | null>(null);
  useEffect(() => {
    let live = true;
    decode(raw, "score").then((value) => { if (live) setPack({ raw, value }); });
    return () => { live = false; };
  }, [raw]);
  if (!hash || pack?.raw !== raw) return null;
  const n = Number(hash.get("s"));
  if (!pack.value || !Number.isInteger(n) || n < 1 || n > SCORERS) return <BadLink>Ask the person who sent it to send it again.</BadLink>;
  return <Session key={pack.value.pack + n} scorer={n} pack={pack.value} />;
}

function Session({ scorer, pack }: { scorer: number; pack: ScorePack }) {
  const store = `unasked-score-${pack.pack}-${scorer}`;
  const [agreed, setAgreed] = useSaved(`${store}-ok`, false);
  const [chosen, setChosen] = useSaved<Record<string, Label>>(store, {});
  const [done, setDone] = useSaved(`${store}-done`, false);
  const left = pack.items.filter((i) => !chosen[i.id]).length;
  if (!agreed) return (
    <Consent minutes={12} onAgree={() => setAgreed(true)}>
      <p>You’ll read {pack.items.length} replies and choose what each one is about. You won’t see the original messages.</p>
    </Consent>
  );
  if (done) return <SendCode heading="All scored. Thank you." code={{ kind: "scorer", pack: pack.pack, scorer, labels: chosen }} />;
  return (
    <div className="narrow">
      <h1>What is each reply about?</h1>
      <p>Each reply was a helper’s first question to a student stuck on the jacket problem. Choose the one description it fits best. Work alone, and don’t talk to the other scorer until you’ve both finished.</p>
      <ol className="score-list">
        {pack.items.map((item, i) => (
          <li key={item.id}>
            <p id={`t-${item.id}`} className="reply reply-shown">{item.text}</p>
            <LabelPicker describedBy={`t-${item.id}`} name={`Reply ${i + 1}`} value={chosen[item.id]} onChange={(l) => setChosen((c) => ({ ...c, [item.id]: l }))} />
          </li>
        ))}
      </ol>
      <p role="status">{left === 0 ? "All done. You can still change any of them." : `${left} left`}</p>
      <button type="button" className="go" disabled={left > 0} onClick={() => setDone(true)}>Finish scoring</button>
    </div>
  );
}

export function LabelPicker({ name, value, describedBy, onChange }: { name: string; value: Label | undefined; describedBy: string; onChange: (l: Label) => void }) {
  return (
    <select aria-label={name} aria-describedby={describedBy} value={value ?? ""} onChange={(e) => onChange(e.target.value as Label)}>
      <option value="" disabled>Choose what it’s about</option>
      {labels.map((l) => <option key={l} value={l}>{labelText(l)}</option>)}
    </select>
  );
}
