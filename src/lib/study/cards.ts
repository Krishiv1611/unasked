/** The Stranger Test: cards, schedule and scoring labels. Frozen before the first response. See study/PROTOCOL.md. */

export type CardId = "A" | "B" | "C" | "D" | "E" | "F";
export type Method = "U" | "P";

export interface Card {
  id: CardId;
  /** The wrong answer this thought leads to. Messages should not state it. */
  answer: string;
  scenario: string;
  /** What a first reply has to be about to count as relevant. */
  target: string;
  /** True when Unasked offers this thought as an example. D and F are left out on purpose. */
  listed: boolean;
}

export const cards: Card[] = [
  { id: "A", answer: "75", scenario: "I added a quarter of the sale price back.", target: "Compares what the quarter was taken from: the old price or the sale price", listed: true },
  { id: "B", answer: "75", scenario: "I used the percent left as a dollar price.", target: "Separates the percent left from an amount of money", listed: true },
  { id: "C", answer: "45", scenario: "I took 25% off $60, as if $60 was the original price.", target: "Asks when the $60 price applies: before or after the sale", listed: true },
  { id: "D", answer: "45", scenario: "From 0.75x = 60, I got x = 60 × 0.75.", target: "Asks how to undo the multiplication", listed: false },
  { id: "E", answer: "240", scenario: "I thought $60 was the money the customer saved.", target: "Separates the amount paid from the amount saved", listed: true },
  { id: "F", answer: "240", scenario: "I thought you pay 25% after 25% off.", target: "Separates the part you still pay from the part taken off", listed: false },
];

export const cardById = Object.fromEntries(cards.map((c) => [c.id, c])) as Record<CardId, Card>;

export interface Turn {
  method: Method;
  card: CardId;
}

/** Every card appears once per method. Every writer uses each method once, on different answers. */
export const schedule: Record<number, [Turn, Turn]> = {
  1: [{ method: "U", card: "A" }, { method: "P", card: "D" }],
  2: [{ method: "P", card: "B" }, { method: "U", card: "C" }],
  3: [{ method: "U", card: "D" }, { method: "P", card: "E" }],
  4: [{ method: "P", card: "C" }, { method: "U", card: "F" }],
  5: [{ method: "U", card: "E" }, { method: "P", card: "A" }],
  6: [{ method: "P", card: "F" }, { method: "U", card: "B" }],
};

export const WRITERS = 6;
export const READERS = 3;
export const SCORERS = 2;
export const SECONDS_PER_CARD = 120;

export const extraLabels = {
  generic: "Too general: it could be sent to anyone who is stuck",
  ambiguous: "Unclear, or fits more than one of these",
  answer: "Gives the answer or solves the step",
} as const;

export type Label = CardId | keyof typeof extraLabels;
export const labels: Label[] = [...cards.map((c) => c.id), "generic", "ambiguous", "answer"];
export const labelText = (l: Label): string => (l in extraLabels ? extraLabels[l as keyof typeof extraLabels] : cardById[l as CardId].target);

/** Flags a message that states its wrong answer. "75%" is part of the lesson, so it doesn't count. */
export function statesAnswer(text: string, card: CardId): boolean {
  const n = cardById[card].answer;
  const words = { "75": "seventy[- ]?five", "45": "forty[- ]?five", "240": "two hundred(?: and)? forty" }[n];
  return new RegExp(`(?:(?<![\\d.])${n}(?:\\.0+)?(?!\\d|\\.\\d)|\\b${words}\\b)(?!\\s*%|\\s*percent|\\s*per cent)`, "i").test(text);
}

export function plainForm(follow: string, tried: string, help: string): string {
  const end = (s: string, mark: string) => (/[.?!]$/.test(s) ? s : s + mark);
  return `I follow ${end(follow.trim(), ".")} I tried ${end(tried.trim(), ".")} Could you help me ${end(help.trim(), "?")}`;
}
