"use client";

import { useEffect, useState } from "react";
import { CODERS, messageCodes, type AttemptPack, type Judgement, type Match, type MessageCode } from "@/lib/study/attempt";
import { decode } from "@/lib/study/codes";
import { jacket } from "@/lib/lesson";
import { BadLink, Consent, SendCode, useHash, useSaved } from "./shared";

export function CheckAttempts() {
  const hash = useHash();
  const raw = hash?.get("pack") ?? "";
  const [pack, setPack] = useState<{ raw: string; value: AttemptPack | null } | null>(null);
  useEffect(() => {
    let live = true;
    decode(raw, "attempt-pack").then((value) => { if (live) setPack({ raw, value }); });
    return () => { live = false; };
  }, [raw]);
  if (!hash || pack?.raw !== raw) return null;
  const n = Number(hash.get("c"));
  if (!pack.value || !Number.isInteger(n) || n < 1 || n > CODERS) return <BadLink>Ask the person who sent it to send it again. If it still won’t open, try a newer phone or a computer.</BadLink>;
  return <Session key={pack.value.pack + n} coder={n} pack={pack.value} />;
}

/** False for a moment after the screen changes, so a double tap can't answer the next question unread. */
function useSettled(screen: string): boolean {
  const [settled, setSettled] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setSettled(screen), 400);
    return () => clearTimeout(t);
  }, [screen]);
  return settled === screen;
}

function Session({ coder, pack }: { coder: number; pack: AttemptPack }) {
  const store = `unasked-check-${pack.pack}-${coder}`;
  const [agreed, setAgreed] = useSaved(`${store}-ok`, false);
  const [done, setDone] = useSaved<Record<string, Judgement>>(store, {});
  const at = pack.items.findIndex((i) => !done[i.id]);
  const item = pack.items[at];
  // Saved, so a reload can't let anyone change this answer after seeing the writer's own account.
  const [chosen, setChosen] = useSaved<{ id: string; code: MessageCode } | null>(`${store}-code`, null);
  const code = chosen && chosen.id === item?.id ? chosen.code : null;

  const calm = useSettled(`${item?.id}/${code}/${agreed}`);

  if (!agreed) {
    return (
      <Consent minutes={Math.max(5, Math.ceil(pack.items.length / 3))} onAgree={() => setAgreed(true)}>
        <p>You’ll read {pack.items.length} short messages from people stuck on a maths problem, and say what each one tells a friend. Work alone. Don’t compare with the other person until you’ve both finished.</p>
      </Consent>
    );
  }
  if (!item) return <SendCode heading="All sorted. Thank you." code={{ kind: "attempt-coder", pack: pack.pack, coder, judgements: done }} />;

  const finish = (match: Match) => {
    setDone((d) => ({ ...d, [item.id]: { code: code!, match } }));
    window.scrollTo({ top: 0 });
  };
  return (
    <div className="narrow practice" key={item.id}>
      <h1 className="prompt">Message {at + 1} of {pack.items.length}</h1>
      <p className="problem">{jacket.problem}</p>
      <blockquote className="bubble bubble-read keep-lines">{item.text}</blockquote>
      {code === null ? (
        <>
          <p><strong>What does it tell a friend?</strong> If two fit, choose the first one.</p>
          <div className="replies">
            {(Object.keys(messageCodes) as MessageCode[]).map((k) => <button key={k} type="button" className="reply" disabled={!calm} onClick={() => setChosen({ id: item.id, code: k })}>{messageCodes[k]}</button>)}
          </div>
        </>
      ) : (
        <>
          <p>You chose: <strong>{messageCodes[code]}</strong></p>
          <div className="page page-compact">
            <strong>What the writer told us they were thinking</strong>
            <p className="attempt keep-lines">{item.thought}</p>
          </div>
          <p><strong>Would a friend learn that from the message?</strong></p>
          <div className="replies">
            <button type="button" className="reply" disabled={!calm} onClick={() => finish("yes")}>Yes</button>
            <button type="button" className="reply" disabled={!calm} onClick={() => finish("partly")}>Partly</button>
            <button type="button" className="reply" disabled={!calm} onClick={() => finish("no")}>No</button>
          </div>
        </>
      )}
    </div>
  );
}
