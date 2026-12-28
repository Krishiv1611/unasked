"use client";

import { useEffect, useRef, useState } from "react";
import { READERS } from "@/lib/study/cards";
import { decode, shuffled, type ReaderPack } from "@/lib/study/codes";
import { BadLink, Consent, JacketSteps, SendCode, useHash, useSaved } from "./shared";

export function Read() {
  const hash = useHash();
  const raw = hash?.get("pack") ?? "";
  const [pack, setPack] = useState<{ raw: string; value: ReaderPack | null } | null>(null);
  useEffect(() => {
    let live = true;
    decode(raw, "pack").then((value) => { if (live) setPack({ raw, value }); });
    return () => { live = false; };
  }, [raw]);
  if (!hash || pack?.raw !== raw) return null;
  const n = Number(hash.get("r"));
  if (!pack.value || !Number.isInteger(n) || n < 1 || n > READERS) return <BadLink>It may have been cut off by your chat app. Ask the person who sent it to send it again.</BadLink>;
  return <Session key={pack.value.pack + n} reader={n} pack={pack.value} />;
}

function Session({ reader, pack }: { reader: number; pack: ReaderPack }) {
  const store = `unasked-read-${pack.pack}-${reader}`;
  const [agreed, setAgreed] = useSaved(`${store}-ok`, false);
  const [replies, setReplies] = useSaved<{ id: string; text: string }[]>(store, []);
  const [note, setNote] = useSaved<string | null>(`${store}-note`, null);
  const order = shuffled(pack.items, `${pack.pack}/${reader}`);
  const item = order[replies.length];

  if (!agreed) {
    return (
      <Consent minutes={12} onAgree={() => setAgreed(true)}>
        <p>You’ll read {order.length} short messages from classmates who are stuck on the same maths problem. For each one, write the first question you’d ask back.</p>
      </Consent>
    );
  }
  if (item) return <One key={item.id} n={replies.length + 1} of={order.length} text={item.text} onDone={(text) => setReplies((r) => [...r, { id: item.id, text }])} />;
  if (note === null) return <Note onDone={setNote} />;
  return <SendCode heading="That’s all of them. Thank you." code={{ kind: "reader", pack: pack.pack, reader, replies, note }} />;
}

function One({ n, of, text, onDone }: { n: number; of: number; text: string; onDone: (t: string) => void }) {
  const [reply, setReply] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo({ top: 0 }); heading.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className="desk">
      <JacketSteps />
      <form className="chat" onSubmit={(e) => { e.preventDefault(); if (reply.trim()) onDone(reply.trim()); }}>
        <h1 ref={heading} tabIndex={-1} className="prompt">Message {n} of {of}</h1>
        <blockquote className="bubble bubble-read">{text}</blockquote>
        <label htmlFor="reply"><strong>What is the first question you would ask this student to help them move forward?</strong></label>
        <p className="small">Don’t solve it. If you need more information, say what you would ask.</p>
        <textarea id="reply" rows={3} value={reply} onChange={(e) => setReply(e.target.value)} />
        <button type="submit" className="go" disabled={!reply.trim()}>{n === of ? "Finish" : "Next message"}</button>
      </form>
    </div>
  );
}

function Note({ onDone }: { onDone: (t: string) => void }) {
  const [text, setText] = useState("");
  return (
    <form className="narrow" onSubmit={(e) => { e.preventDefault(); onDone(text.trim()); }}>
      <h1>One last question</h1>
      <label htmlFor="note">Did some messages look like they were written in the same way? If so, what gave it away?</label>
      <textarea id="note" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
      <p className="small">You can leave this empty.</p>
      <button type="submit" className="go">Continue</button>
    </form>
  );
}
