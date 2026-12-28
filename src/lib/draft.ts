/** The student's draft. Their edited words are never replaced unless they ask. */
import { compose, parseSteps, unsureAsk, UNSURE_THOUGHT, type Choice, type MessageInput, type Place } from "./message";
import { jacket, type Example } from "./lesson";

export interface Draft {
  mode: "jacket" | "own";
  ownProblem: string;
  ownSteps: string;
  place: Place;
  thought: Choice | null;
  ask: Choice | null;
  includeProblem: boolean;
  hintOnly: boolean;
  includeLink: boolean;
  /** Set once the student edits the message by hand. */
  edited: { text: string; builtFrom: string } | null;
}

export type DraftEvent =
  | { type: "mode"; mode: Draft["mode"] }
  | { type: "ownProblem"; text: string }
  | { type: "ownSteps"; text: string }
  | { type: "place"; place: Place }
  | { type: "thought"; text: string }
  | { type: "ask"; text: string }
  | { type: "example"; example: Example }
  | { type: "unsure" }
  | { type: "toggle"; key: "includeProblem" | "hintOnly" | "includeLink" }
  | { type: "edit"; text: string }
  | { type: "rebuild" }
  | { type: "reset" };

export const emptyDraft: Draft = {
  mode: "jacket",
  ownProblem: "",
  ownSteps: "",
  place: null,
  thought: null,
  ask: null,
  includeProblem: true,
  hintOnly: true,
  includeLink: false,
  edited: null,
};

/** The draft someone finds when they come from one of our coding or physics cases. */
export function draftFrom(problem: string, steps: string[]): Draft {
  return { ...emptyDraft, mode: "own", ownProblem: problem, ownSteps: steps.join("\n") };
}

/** True once there is something of theirs in it that must not be replaced. */
export function hasWork(d: Draft, ours: string[]): boolean {
  return Boolean(d.edited || d.thought || d.ask || (d.ownProblem.trim() && !ours.includes(d.ownProblem)));
}

export function draftSteps(d: Draft) {
  return d.mode === "jacket" ? jacket.steps : parseSteps(d.ownSteps);
}

export function draftProblem(d: Draft): string {
  return d.mode === "jacket" ? jacket.problem : d.ownProblem;
}

export function toInput(d: Draft, link: string | null): MessageInput {
  return {
    problem: draftProblem(d),
    steps: draftSteps(d),
    place: d.place,
    thought: d.thought,
    ask: d.ask,
    includeProblem: d.includeProblem,
    hintOnly: d.hintOnly,
    link: d.mode === "jacket" && d.includeLink && typeof d.place === "number" ? link : null,
  };
}

const built = (d: Draft, link: string | null) => compose(toInput(d, link));

/** Exactly what will be copied. */
export function finalText(d: Draft, link: string | null): string {
  return d.edited ? d.edited.text : built(d, link);
}

const isChoice = (v: unknown): v is Choice | null =>
  v === null || (typeof v === "object" && typeof (v as Choice).text === "string" && ["typed", "example", "unsure"].includes((v as Choice).source));

/** Checks a draft read back from storage, so a damaged one is ignored instead of breaking the page. */
export function isDraft(v: unknown): v is Draft {
  if (typeof v !== "object" || v === null) return false;
  const d = v as Draft;
  return (
    (d.mode === "jacket" || d.mode === "own") && typeof d.ownProblem === "string" && typeof d.ownSteps === "string" &&
    (d.place === null || d.place === "unsure" || (typeof d.place === "number" && draftSteps(d).some((s) => s.n === d.place))) &&
    isChoice(d.thought) && isChoice(d.ask) &&
    [d.includeProblem, d.hintOnly, d.includeLink].every((b) => typeof b === "boolean") &&
    (d.edited === null || (typeof d.edited === "object" && typeof d.edited.text === "string" && typeof d.edited.builtFrom === "string"))
  );
}

/** The student edited, then changed a choice, so the two no longer agree. */
export function editIsBehind(d: Draft, link: string | null): boolean {
  return d.edited !== null && d.edited.builtFrom !== built(d, link);
}

export function canCopy(d: Draft, link: string | null): boolean {
  if (d.edited) return d.edited.text.trim().length > 0;
  return (d.place !== null || draftSteps(d).length === 0) && Boolean(d.thought?.text.trim() || d.ask?.text.trim());
}

/** Finds the chosen step again after the pasted steps change. Clears it rather than guess. */
function followStep(before: { text: string }[], after: { text: string }[], place: Place): Place {
  if (typeof place !== "number") return place;
  const text = before[place - 1]?.text;
  if (text === undefined) return null;
  if (after[place - 1]?.text === text) return place;
  const matches = after.flatMap((s, i) => (s.text === text ? [i + 1] : []));
  if (matches.length === 1) return matches[0]!;
  const onlyThisLineChanged = matches.length === 0 && after.length === before.length && after.every((s, i) => i === place - 1 || s.text === before[i]!.text);
  return onlyThisLineChanged ? place : null;
}

const typed = (text: string): Choice | null => (text ? { text, source: "typed" } : null);

export function reduceDraft(d: Draft, e: DraftEvent, link: string | null = null): Draft {
  switch (e.type) {
    case "mode":
      return e.mode === d.mode ? d : { ...emptyDraft, ownProblem: d.ownProblem, ownSteps: d.ownSteps, mode: e.mode };
    case "ownProblem":
      return { ...d, ownProblem: e.text };
    case "ownSteps": {
      const next = { ...d, ownSteps: e.text };
      return { ...next, place: draftSteps(next).length ? followStep(draftSteps(d), draftSteps(next), d.place) : null };
    }
    case "place": {
      // An "I'm not sure" request depends on the step, so refresh it. Leave real words alone.
      const ask = d.ask?.source === "unsure" ? { ...d.ask, text: unsureAsk(e.place, d.mode === "own") } : d.ask;
      return { ...d, place: e.place, ask };
    }
    case "thought":
      return { ...d, thought: typed(e.text) };
    case "ask":
      return { ...d, ask: typed(e.text) };
    case "example":
      return {
        ...d,
        thought: { text: e.example.thought, source: "example", exampleId: e.example.id },
        ask: { text: e.example.ask, source: "example", exampleId: e.example.id },
      };
    case "unsure":
      return {
        ...d,
        thought: d.thought?.source === "typed" && d.thought.text.trim() ? d.thought : { text: UNSURE_THOUGHT, source: "unsure" },
        ask: d.ask?.source === "typed" && d.ask.text.trim() ? d.ask : { text: unsureAsk(d.place, d.mode === "own"), source: "unsure" },
      };
    case "toggle":
      return { ...d, [e.key]: !d[e.key] };
    case "edit":
      return { ...d, edited: { text: e.text, builtFrom: d.edited?.builtFrom ?? built(d, link) } };
    case "rebuild":
      return { ...d, edited: null };
    case "reset":
      return { ...emptyDraft, mode: d.mode };
  }
}
