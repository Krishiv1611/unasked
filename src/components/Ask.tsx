"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { canCopy, draftProblem, draftSteps, editIsBehind, emptyDraft, finalText, isDraft, reduceDraft, toInput, type Draft, type DraftEvent } from "@/lib/draft";
import { helperLink } from "@/lib/helperLink";
import { examplesForStep, jacket } from "@/lib/lesson";
import { composeLines, HINT_LINE, MAX_STEPS } from "@/lib/message";
import { canCheck, checkParts, trustBoxes } from "@/lib/parts";
import { useTabState } from "@/lib/tabState";
import { CopyButton } from "./CopyButton";
import { FindIt } from "./FindIt";
import { ShowBig } from "./ShowBig";
import { WordCheck } from "./WordCheck";

const noStore = () => () => {};
const useOrigin = () => useSyncExternalStore(noStore, () => window.location.origin, () => "");

interface Drafts { draft: Draft; previous: Draft | null }
const isDrafts = (v: unknown): v is Drafts =>
  typeof v === "object" && v !== null && isDraft((v as Drafts).draft) && ((v as Drafts).previous === null || isDraft((v as Drafts).previous));

/** In our tests with people the same editor runs without the extras, and hands its text back instead of copying it. */
export function Ask({ onDone, saveAs = "unasked-ask", examples = true }: { onDone?: (text: string) => void; saveAs?: string; examples?: boolean }) {
  const study = onDone !== undefined;
  const origin = useOrigin();
  const [blank] = useState<Drafts>(() => ({ draft: study ? { ...emptyDraft, includeProblem: false, hintOnly: false } : emptyDraft, previous: null }));
  const [{ draft }, setDrafts] = useTabState<Drafts>(saveAs, blank, isDrafts);
  const change = (state: Drafts, event: DraftEvent): Drafts => {
    const d = state.draft;
    if (event.type === "mode" && event.mode !== d.mode) return { draft: state.previous ?? reduceDraft(d, event), previous: d };
    return { ...state, draft: reduceDraft(d, event, linkFor(d, origin)) };
  };
  const send = (event: DraftEvent) => setDrafts((state) => change(state, event));
  const [showExamples, setShowExamples] = useState(false);
  const [finding, setFinding] = useState(false);
  const thoughtBox = useRef<HTMLTextAreaElement>(null);

  const link = linkFor(draft, origin);
  const steps = draftSteps(draft);
  const own = draft.mode === "own";
  // Without steps there is no place to point at, so nobody should have to say they are lost at the start.
  const noSteps = steps.length === 0;
  const waiting = draft.place === null && !noSteps;
  const text = finalText(draft, link);
  const lines = composeLines(toInput(draft, link));
  const ready = canCopy(draft, link);
  const typed = [draft.thought, draft.ask].map((c) => (c?.source === "typed" ? c.text : "")).join("\n");
  const found = checkParts(text, [draftProblem(draft), HINT_LINE]);
  // Once the message is edited by hand, the boxes may no longer match it, so only the message counts.
  const all = draft.edited ? found : trustBoxes(found, { attempt: draft.thought?.text, request: draft.ask?.text });
  const parts = noSteps ? all.filter((p) => p.id !== "place" || p.found) : all;
  const attemptIsVague = !draft.edited && draft.thought?.source === "typed" && parts.some((p) => p.id === "attempt" && p.vague);
  // Only offered to someone who hasn't said what they did.
  const needsFinding = !draft.thought?.text.trim() || draft.thought.source === "unsure" || attemptIsVague;
  // Shows which boxes have something in them. It doesn't judge the words: see WordCheck.
  const strip: [string, boolean][] = [
    ...(noSteps ? [] : [["Where", typeof draft.place === "number"] as [string, boolean]]),
    ["What you tried", draft.thought !== null && draft.thought.source !== "unsure" && draft.thought.text.trim() !== "" && !attemptIsVague],
    ["What you want", Boolean(draft.ask?.text.trim())],
  ];
  const options = own || !examples ? [] : examplesForStep(draft.place);
  const usesExample = draft.thought?.source === "example" || draft.ask?.source === "example";
  const borrowed = draft.thought?.source === "example" ? draft.thought.exampleId : undefined;
  const fromAnotherStep = borrowed !== undefined && typeof draft.place === "number" && !options.some((e) => e.id === borrowed);
  const usesTyped = draft.thought?.source === "typed" || draft.ask?.source === "typed";

  return (
    <div className="ask">
      <form className="build" onSubmit={(e) => e.preventDefault()}>
        {!study && <h1>What are you stuck on?</h1>}

        {!study && <fieldset className="modes">
          <legend className="sr-only">Which problem?</legend>
          {(["jacket", "own"] as const).map((m) => (
            <label key={m}>
              <input type="radio" name="mode" checked={draft.mode === m}
                onChange={() => { send({ type: "mode", mode: m }); setShowExamples(false); }} />
              <span>{m === "jacket" ? "The jacket problem" : "My own problem"}</span>
            </label>
          ))}
        </fieldset>}

        {own ? (
          <div className="fields">
            <label htmlFor="own-problem">The problem</label>
            <textarea id="own-problem" rows={3} value={draft.ownProblem}
              onChange={(e) => send({ type: "ownProblem", text: e.target.value })} />
            <label htmlFor="own-steps">The steps you were given, one on each line</label>
            <textarea id="own-steps" rows={5} value={draft.ownSteps} aria-describedby="own-steps-note"
              onChange={(e) => send({ type: "ownSteps", text: e.target.value })} />
            <p id="own-steps-note" className="small">No steps? Leave it empty. Nothing you type here leaves this page.</p>
            {steps.length === MAX_STEPS && <p className="notice">We show the first {MAX_STEPS} steps. Paste only the part around where you got lost.</p>}
          </div>
        ) : (
          <p className="problem">{jacket.problem}</p>
        )}

        {!noSteps && <fieldset className="point">
          <legend>1. Where does it stop making sense?</legend>
          {steps.map((s) => (
            <label key={s.n} className="step">
              <input type="radio" name="place" checked={draft.place === s.n} onChange={() => send({ type: "place", place: s.n })} />
              <span className="step-n">{s.n}</span>
              <span className="step-text">{s.text}</span>
            </label>
          ))}
          <label className="step step-unsure">
            <input type="radio" name="place" checked={draft.place === "unsure"} onChange={() => send({ type: "place", place: "unsure" })} />
            <span className="step-text">I’m not sure where</span>
          </label>
        </fieldset>}

        <fieldset className="fields" disabled={waiting}>
          <legend>{noSteps ? 1 : 2}. What did you try, or think it meant?</legend>
          <textarea ref={thoughtBox} aria-label="What did you try, or think it meant?" rows={3}
            placeholder={waiting ? "Pick a step first" : "I tried… / I thought…"}
            value={draft.thought?.text ?? ""} onChange={(e) => send({ type: "thought", text: e.target.value })} />
          {attemptIsVague && <p className="notice">What did you try? Name a number, a word or what you did.</p>}
          {!study && !waiting && !finding && needsFinding && <button type="button" className="quiet" onClick={() => setFinding(true)}>Not sure what you did? Help me find it</button>}
          {finding && <FindIt key={draftProblem(draft)} problem={draftProblem(draft)} onClose={() => setFinding(false)} onFound={(found) => { send({ type: "thought", text: found }); setFinding(false); thoughtBox.current?.focus(); }} />}
          <label htmlFor="want">{noSteps ? 2 : 3}. What do you want to know?</label>
          <textarea id="want" rows={2} value={draft.ask?.text ?? ""} placeholder={waiting ? "" : "Why…? / How can I tell…?"}
            onChange={(e) => send({ type: "ask", text: e.target.value })} />

          <div className="helps">
            <button type="button" className="quiet" onClick={() => send({ type: "unsure" })}>I don’t know how to say it</button>
            {!own && draft.place !== null && options.length > 0 && (
              <button type="button" className="quiet" aria-expanded={showExamples} onClick={() => setShowExamples((v) => !v)}>
                {showExamples ? "Hide examples" : `Show ${options.length === 1 ? "an example" : `${options.length} examples`}`}
              </button>
            )}
          </div>
          {!own && examples && draft.place !== null && options.length === 0 && (
            <p className="small">We haven’t written examples for this step. Your own words will do.</p>
          )}
          {showExamples && options.length > 0 && (
            <div className="examples">
              <p className="small">Our team wrote these. They aren’t from real students. Pick one only if it’s what you thought.</p>
              {options.map((e) => (
                <button key={e.id} type="button" className="example" aria-pressed={draft.thought?.exampleId === e.id}
                  onClick={() => send({ type: "example", example: e })}>
                  {e.thought}
                </button>
              ))}
              <button type="button" className="example example-none"
                onClick={() => {
                  setShowExamples(false);
                  if (draft.thought?.source === "example") send({ type: "thought", text: "" });
                  if (draft.ask?.source === "example") send({ type: "ask", text: "" });
                  thoughtBox.current?.focus();
                }}>
                None of these. I’ll say it my way.
              </button>
            </div>
          )}
        </fieldset>
        {!study && (
          <p className="small">
            This tab keeps your draft if the page reloads, and forgets it when you close the tab.{" "}
            <button type="button" className="quiet" onClick={() => { setDrafts(blank); setShowExamples(false); }}>Clear it now</button>
          </p>
        )}
      </form>

      <section className="out" aria-labelledby="mine">
        <h2 id="mine">Does this sound like you?</h2>
        {!study && !draft.edited && (
          <ul className="strip" aria-label="What you’ve filled in">
            {strip.map(([label, filled]) => <li key={label} data-filled={filled || undefined}>{label}<span className="sr-only">{filled ? ": filled in" : ": empty"}</span></li>)}
          </ul>
        )}
        {draft.edited ? (
          <>
            <textarea className="bubble bubble-edit" aria-label="Your question" rows={9} value={draft.edited.text}
              onChange={(e) => send({ type: "edit", text: e.target.value })} />
            {editIsBehind(draft, link) && (
              <p className="notice">You edited this, so your newer choices aren’t in it.</p>
            )}
            <button type="button" className="quiet" onClick={() => send({ type: "rebuild" })}>Drop my edits and rebuild it</button>
          </>
        ) : (
          <>
            <div className="bubble" data-empty={!ready || undefined}>
              {ready ? (
                lines.map((line, i) => (
                  <p key={i}>
                    {line.map((s, j) => (
                      <span key={j}>
                        {j > 0 && " "}
                        {s.source === "typed" ? <mark>{s.text}</mark> : s.source === "example" ? <span className="ours">{s.text}</span> : s.text}
                      </span>
                    ))}
                  </p>
                ))
              ) : (
                <p>{waiting || noSteps ? "i don’t get it" : "Now say what you tried or thought."}</p>
              )}
            </div>
            {ready && (
              <>
                {(usesTyped || usesExample) && (
                  <p className="small key">
                    {usesTyped && <span><mark>Highlighted</mark> words are yours.</span>}{" "}
                    {usesExample && <span><span className="ours">Underlined</span> words are our example. Change them if they aren’t quite what you thought.</span>}
                  </p>
                )}
                <button type="button" className="quiet" onClick={() => send({ type: "edit", text })}>Edit the words</button>
              </>
            )}
          </>
        )}

        {ready && fromAnotherStep && !draft.edited && (
          <p className="notice">You picked that example for a different step. Check it still says what you thought.</p>
        )}
        {ready && own && !draft.ownProblem.trim() && !draft.edited && (
          <p className="notice">Your friend can’t see the problem yet. Add it at the top.</p>
        )}
        {onDone ? (
          <button type="button" className="go" disabled={!ready} onClick={() => onDone(text)}>Use this message</button>
        ) : (
          <>
            <CopyButton text={text} disabled={!ready} share />
            <ShowBig text={text} disabled={!ready} />
            <p className="small">Hard to say it out loud? Show it on your screen and turn it round.</p>
          </>
        )}
        {!study && ready && <Link className="next" href="/try">Try a new problem alone or with a friend</Link>}

        {(ready || draft.edited) && (
          <>
            <WordCheck parts={parts} english={canCheck(draft.edited ? draft.edited.text.replace(draftProblem(draft), "") : typed)} />
            {!study && <fieldset className="options">
              <legend className="sr-only">What to include</legend>
              {draftProblem(draft).trim() && <Toggle on={draft.includeProblem} label="Include the problem" flip={() => send({ type: "toggle", key: "includeProblem" })} />}
              <Toggle on={draft.hintOnly} label="Ask for a hint, not the answer" flip={() => send({ type: "toggle", key: "hintOnly" })} />
              {!own && typeof draft.place === "number" && (
                <Toggle on={draft.includeLink} label="Add a link that opens at this step" flip={() => send({ type: "toggle", key: "includeLink" })} />
              )}
            </fieldset>}
          </>
        )}
      </section>
    </div>
  );
}

function linkFor(d: Draft, origin: string): string | null {
  return origin && typeof d.place === "number" ? helperLink(origin, d.place) : null;
}

function Toggle({ on, label, flip }: { on: boolean; label: string; flip: () => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={on} onChange={flip} />
      <span>{label}</span>
    </label>
  );
}
