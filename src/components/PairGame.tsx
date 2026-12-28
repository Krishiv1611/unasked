"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { dealOf, gameLink, nextNumber, outcome, parseGame, type Game, type Pick } from "@/lib/pairGame";
import { useTabState } from "@/lib/tabState";
import { CluePicker, ClueReadback } from "./Clue";
import { CopyButton } from "./CopyButton";

const onHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export function PairGame() {
  const hash = useSyncExternalStore(onHash, () => window.location.hash, () => "");
  const sent = parseGame(hash);
  if (sent === "bad") {
    return (
      <div className="narrow practice">
        <h1>This link isn’t complete</h1>
        <p>Ask your friend to send it again, or <a href="/try">start a game yourself</a>.</p>
      </div>
    );
  }
  return sent === null ? <Writer /> : <Friend key={sent} number={sent} message={null} />;
}

function Heading({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);
  return <h1 ref={ref} tabIndex={-1}>{children}</h1>;
}

function Problem({ game }: { game: Game }) {
  return (
    <>
      <p className="problem">{game.problem}</p>
      {game.code && <pre className="snippet"><code>{game.code.join("\n")}</code></pre>}
    </>
  );
}

interface WriterState { number: number | null; text: string; passed: boolean; played: number[]; ready: boolean; /** Did they expect to be understood? */ sure?: boolean | null }
const fresh: WriterState = { number: null, text: "", passed: false, played: [], ready: false };
const isWriter = (v: unknown): v is WriterState => {
  const s = v as WriterState | null;
  return (
    typeof s === "object" && s !== null && typeof s.text === "string" && typeof s.passed === "boolean" && typeof s.ready === "boolean" && [undefined, null, true, false].includes(s.sure) &&
    Array.isArray(s.played) && s.played.every((n) => Number.isInteger(n)) &&
    (s.number === null || typeof parseGame(`#game=${s.number}`) === "number")
  );
};

function Writer() {
  const [state, setState] = useTabState<WriterState>("unasked-game", fresh, isWriter);
  const { number, text, passed, played } = state;
  const deal = (before: number[], ready: boolean) => setState({ number: nextNumber(Math.random, before), text: "", passed: false, played: before, ready, sure: null });

  if (number === null) {
    return (
      <div className="narrow practice">
        <h1>Can they tell what you were thinking?</h1>
        <p>A game for two. You both see the same problem. Only you get a card saying how you went wrong.</p>
        <p>Write a message asking for help. Your friend asks you one question back, then says which thought you had. If they can’t tell, your message needs one more sentence.</p>
        <div className="actions">
          <button type="button" className="go" onClick={() => deal([], true)}>Give me a card</button>
          <Link className="go go-second" href="/try/both">On your own? Ask both classmates</Link>
        </div>
        <p>You can also <Link href="/try/alone">practise writing alone</Link>. For a class, <Link href="/pairs">print it</Link>.</p>
      </div>
    );
  }

  const { game, side, deal: current } = dealOf(number);
  if (!state.ready) {
    return (
      <div className="narrow practice" key={`hand-${number}`}>
        <Heading>Who’s writing this time?</Heading>
        <p>Give them the phone. Everyone else, look away: the next screen shows their card.</p>
        <div className="actions"><button type="button" className="go" onClick={() => setState({ ...state, ready: true })}>I’m writing. Show my card</button></div>
      </div>
    );
  }
  if (passed) {
    return (
      <Friend
        key={number}
        number={number}
        message={text}
        sure={state.sure ?? null}
        onRevise={() => setState({ ...state, passed: false, sure: null })}
        onAgain={() => deal([...played, current].slice(-7), false)}
      />
    );
  }

  const link = gameLink(window.location.origin, number);
  return (
    <div className="narrow practice" key={`write-${number}`}>
      <Heading>Your card</Heading>
      <div className="page page-compact">
        <Problem game={game} />
        <p className="attempt">{game.cards[side].thought}</p>
      </div>
      <p>It’s wrong, and you can’t see why. Don’t show anyone this card.</p>
      <label htmlFor="game-message"><strong>Text your friend for a hint. {game.tell}</strong></label>
      <textarea id="game-message" className="bubble bubble-edit" rows={5} value={text} onChange={(e) => setState({ ...state, text: e.target.value })} />
      <fieldset className="modes">
        <legend>Will they be able to tell what you were thinking?</legend>
        {([[true, "I’m sure"], [false, "Not sure"]] as const).map(([v, words]) => (
          <label key={words}><input type="radio" name="sure" checked={state.sure === v} onChange={() => setState({ ...state, sure: v })} /><span>{words}</span></label>
        ))}
      </fieldset>
      <div className="actions">
        <button type="button" className="go" disabled={!text.trim()} onClick={() => setState({ ...state, passed: true })}>Hide my card and pass the phone</button>
        <button type="button" className="quiet" onClick={() => setState(fresh)}>Stop playing</button>
      </div>
      <h2>Friend not here?</h2>
      <p>Send it to them. The link only says which game it is. Your words stay in your own chat.</p>
      <CopyButton text={`${text.trim()}\n\nWhat would you ask me back? ${link}`} disabled={!text.trim()} share label="Copy my message and the link" done="Copied. Paste it into your chat." />
    </div>
  );
}

interface FriendState { question: string; asked: boolean; pick: Pick | null }
const unread: FriendState = { question: "", asked: false, pick: null };
const isFriend = (v: unknown): v is FriendState => {
  const s = v as FriendState | null;
  return typeof s === "object" && s !== null && typeof s.question === "string" && typeof s.asked === "boolean" && [null, "A", "B", "unsure"].includes(s.pick);
};

/** What they expected against what happened. Feeling clear and being clear aren't the same. */
function hunch(sure: boolean, match: boolean): string {
  if (sure) return match ? "The writer was sure you’d be able to tell, and was right." : "The writer was sure you’d be able to tell. It’s easy to feel clear when you already know what you meant.";
  return match ? "The writer wasn’t sure you’d be able to tell. It was clearer than they thought." : "The writer wasn’t sure you’d be able to tell, and that hunch was right.";
}

function Friend({ number, message, sure = null, onRevise, onAgain }: { number: number; message: string | null; sure?: boolean | null; onRevise?: () => void; onAgain?: () => void }) {
  // On a shared phone the next round must start clean, so only a friend with their own link keeps a draft.
  const [state, setState] = useTabState<FriendState>(message === null ? `unasked-friend-${number}` : null, unread, isFriend);
  const [clue, setClue] = useState<number | null>(null);
  const { question, asked, pick } = state;
  const { game, side } = dealOf(number);

  const theirs = message !== null && (
    <figure className="bubble-wrap">
      <figcaption>Their message</figcaption>
      <blockquote className="bubble bubble-read">{message}</blockquote>
    </figure>
  );

  if (!asked) {
    return (
      <div className="narrow practice" key="ask">
        <Heading>Your friend is stuck</Heading>
        <Problem game={game} />
        {theirs || <p>Their message is in your chat. Read it, then come back here.</p>}
        <form onSubmit={(e) => { e.preventDefault(); if (question.trim()) setState({ ...state, asked: true }); }}>
          <label htmlFor="game-question">What’s the first question you’d ask them back?</label>
          <textarea id="game-question" rows={3} value={question} onChange={(e) => setState({ ...state, question: e.target.value })} />
          {message !== null && <CluePicker text={message} selected={clue} onSelect={setClue} />}
          <button type="submit" className="go" disabled={!question.trim()}>That’s my question</button>
        </form>
      </div>
    );
  }

  if (pick === null) {
    return (
      <div className="narrow practice" key="pick">
        <Heading>What were they thinking?</Heading>
        {theirs}
        <p>{game.same} Which one wrote to you?</p>
        <div className="replies">
          {(["A", "B"] as const).map((id) => (
            <button key={id} type="button" className="reply" onClick={() => setState({ ...state, pick: id })}>{game.cards[id].pick}</button>
          ))}
          <button type="button" className="reply reply-plain" onClick={() => setState({ ...state, pick: "unsure" })}>It could be either</button>
        </div>
      </div>
    );
  }

  const result = outcome(side, pick);
  const title = { match: "You could tell", miss: "It sounded like the other one", both: "The message fits both" }[result];
  return (
    <div className="narrow practice" key="result">
      <Heading>{title}</Heading>
      <div className="page page-compact">
        <strong>What was on the card</strong>
        <p className="attempt">{game.cards[side].pick}</p>
      </div>
      {sure !== null && <p className="notice">{hunch(sure, result === "match")}</p>}
      <figure className="bubble-wrap">
        <figcaption>The question asked back</figcaption>
        <blockquote className="reply bubble-read">{question}</blockquote>
      </figure>
      {message !== null && <ClueReadback text={message} selected={clue} />}
      {result === "match"
        ? <p>Did the question go for that thought too? A blind guess is right half the time, so play another before you celebrate.</p>
        : <p>Which one sentence would have given it away? Add it and try again.</p>}
      {onRevise ? (
        <div className="actions">
          {result !== "match" && <button type="button" className="go" onClick={onRevise}>Change one sentence</button>}
          <button type="button" className={result === "match" ? "go" : "go go-second"} onClick={onAgain}>Play another card</button>
        </div>
      ) : (
        <>
          <CopyButton
            text={`My question: ${question.trim()}\n\n${{ match: "I could tell what you were thinking.", miss: "I thought you’d had the other idea.", both: "Your message fitted both ideas." }[result]}`}
            disabled={false} share label="Copy my question to send back" done="Copied. Paste it into your chat."
          />
          <p><a href="/try">Now send them one of yours</a></p>
        </>
      )}
      <p className="small">Here the thought was handed to you. When you’re really stuck, finding your own is harder. <Link href="/ask">Try it with something of yours</Link>.</p>
    </div>
  );
}
