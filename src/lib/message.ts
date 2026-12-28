/** Builds the message. Pure: the same choices always give the same words. */

export type Place = number | "unsure" | null;

export interface Choice {
  text: string;
  /** typed: the student's words. example: picked from ours. unsure: they said they don't know. */
  source: "typed" | "example" | "unsure";
  exampleId?: string;
}

export interface MessageInput {
  problem: string;
  steps: { n: number; text: string }[];
  place: Place;
  thought: Choice | null;
  ask: Choice | null;
  includeProblem: boolean;
  hintOnly: boolean;
  link: string | null;
}

export type SegmentSource = "frame" | "typed" | "example";

export interface Segment {
  text: string;
  source: SegmentSource;
}

export const HINT_LINE = "A hint would help more than the answer.";
export const UNSURE_PLACE = "I can't tell which step loses me.";
export const UNSURE_START = "I don't know where to start.";
export const UNSURE_THOUGHT = "I don't have my own idea about it yet.";
export const UNSURE_ASK_JACKET = "Could you help me label what each number is before we calculate?";
export const UNSURE_ASK_OWN = "Could you ask me something that helps me find where I'm lost?";

export function unsureAsk(place: Place, ownProblem: boolean): string {
  if (place === "unsure") return "Could we go one step at a time and stop at the first one I can't explain?";
  return ownProblem ? UNSURE_ASK_OWN : UNSURE_ASK_JACKET;
}

function placeText(place: Place, steps: MessageInput["steps"]): string | null {
  if (place === null) return null;
  if (place === "unsure") return steps.length ? UNSURE_PLACE : UNSURE_START;
  const step = steps.find((s) => s.n === place);
  if (!step) return null;
  const quoted = `“${step.text.trim()}”`;
  const isFirst = steps[0]?.n === place;
  return isFirst
    ? `Step ${place} already loses me: ${quoted}`
    : `I'm fine up to step ${place - 1}. Step ${place} loses me: ${quoted}`;
}

/** So a thought typed without a full stop doesn't run into the question after it. */
function closeSentence(text: string): string {
  return /[.?!…:;)]$/.test(text) ? text : `${text}.`;
}

function sourceOf(choice: Choice): SegmentSource {
  return choice.source === "unsure" ? "frame" : choice.source;
}

/** Lines of the message, each made of labelled segments. */
export function composeLines(input: MessageInput): Segment[][] {
  const lines: Segment[][] = [];
  const hasProblem = input.includeProblem && input.problem.trim() !== "";
  if (hasProblem) {
    lines.push([{ text: `The problem: ${input.problem.trim()}`, source: "frame" }]);
  }
  const place = placeText(input.place, input.steps);
  if (place) lines.push([{ text: place, source: "frame" }]);

  const body: Segment[] = [];
  if (input.thought?.text.trim()) {
    body.push({ text: closeSentence(input.thought.text.trim()), source: sourceOf(input.thought) });
  }
  if (input.ask?.text.trim()) {
    body.push({ text: input.ask.text.trim(), source: sourceOf(input.ask) });
  }
  if (body.length) lines.push(body);

  // The closing line only makes sense once there is something to give a hint about.
  if (input.hintOnly && lines.length > (hasProblem ? 1 : 0)) {
    lines.push([{ text: HINT_LINE, source: "frame" }]);
  }
  if (input.link && place) lines.push([{ text: `See the step: ${input.link}`, source: "frame" }]);
  return lines;
}

export function toPlain(lines: Segment[][]): string {
  return lines.map((line) => line.map((s) => s.text).join(" ")).join("\n");
}

export function compose(input: MessageInput): string {
  return toPlain(composeLines(input));
}

export const MAX_STEPS = 30;

/**
 * Pasted steps become numbered lines. Existing numbering is removed so it isn't doubled.
 * Indents are kept, because they change what Python does.
 * A colon only counts after the word "step", because "12 : 4 = 3" is a division.
 */
export function parseSteps(raw: string): { n: number; text: string }[] {
  const rows = raw.split(/\r?\n/).filter((row) => row.trim());
  const shared = Math.min(...rows.map((row) => row.length - row.trimStart().length));
  return rows
    .map((row) => row.slice(shared))
    .map((line) => line.replace(/^\s*(?:step\s*\d{1,2}\s*[.):]|\d{1,2}\s*[.)])\s+/i, "").trimEnd())
    .filter((row) => row.trim())
    .slice(0, MAX_STEPS)
    .map((text, i) => ({ n: i + 1, text }));
}
