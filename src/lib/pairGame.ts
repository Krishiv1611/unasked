/** "Can they tell?" The writer gets one of two thoughts that lead to the same wrong answer. */
import { cases } from "./cases";
import { grapes } from "./pairs";

export type Side = "A" | "B";
export type Pick = Side | "unsure";
export type Outcome = "match" | "miss" | "both";

export interface GameCard {
  /** On the writer's card. */
  thought: string;
  /** How it reads to the friend, who picks after writing a question. */
  pick: string;
}

export interface Game {
  id: string;
  problem: string;
  /** Code to show with the problem, if any. */
  code: string[] | null;
  /** What the writer should mention, so the answer alone never gives the card away. */
  tell: string;
  same: string;
  cards: Record<Side, GameCard>;
}

const problemOf = (id: string) => cases.find((c) => c.id === id)!;

/** Grapes first: the opening has already given away the thoughts behind the other three. */
export const games: readonly Game[] = [
  {
    id: "grapes",
    problem: grapes.problem,
    code: null,
    tell: "Tell them you got 36.",
    same: "Two students got 36, for different reasons.",
    cards: {
      A: { thought: grapes.cards[0].thought, pick: "They thought 12 was how many she ate." },
      B: { thought: grapes.cards[1].thought, pick: "They knew 12 were left, and tried to undo “a third” by multiplying by 3." },
    },
  },
  {
    id: "jacket",
    problem: problemOf("jacket").problem,
    code: null,
    tell: "Tell them you got $75.",
    same: "Two students got $75, for different reasons.",
    cards: {
      A: { thought: "You put a quarter of the $60 back on: 60 + 15 = 75.", pick: "They put a quarter of the $60 back on." },
      B: { thought: "You worked out that 75% was left, and thought that meant $75.", pick: "They read 75% as $75." },
    },
  },
  {
    id: "python",
    problem: problemOf("python").problem,
    code: problemOf("python").lines.map((l) => l.text),
    tell: "Tell them it prints 3.",
    same: "Two students were stuck on this code, with different ideas about it.",
    cards: {
      A: { thought: "You think total = n adds n to the total.", pick: "They think total = n adds n to the total." },
      B: { thought: "You think the loop only runs for the last number.", pick: "They think the loop only runs for the last number." },
    },
  },
  {
    id: "ball",
    problem: problemOf("ball").problem,
    code: null,
    tell: "Tell them you got zero.",
    same: "Two students got zero, for different reasons.",
    cards: {
      A: { thought: "You think that if the speed is zero, the acceleration must be zero too.", pick: "They think zero speed means zero acceleration." },
      B: { thought: "You think the push from your hand cancels out gravity at the top.", pick: "They think a push from the hand cancels out gravity." },
    },
  },
];

export function outcome(card: Side, pick: Pick): Outcome {
  return pick === "unsure" ? "both" : pick === card ? "match" : "miss";
}

export const NUMBERS = 9000;
const DEALS = games.length * 2;

/** A game number stands for one card. It isn't secret, just not readable at a glance. */
export function dealOf(number: number): { game: Game; side: Side; deal: number } {
  const deal = ((number * 7919 + 13) >> 3) % DEALS;
  return { game: games[deal >> 1]!, side: deal % 2 === 0 ? "A" : "B", deal };
}

/** Prefers a problem this pair hasn't played, since a played one has given both its thoughts away. */
export function nextNumber(random: () => number, played: readonly number[]): number {
  const problems = new Set(played.map((d) => d >> 1));
  const fresh = games.findIndex((_, i) => !problems.has(i));
  const last = played.at(-1);
  const wanted = (deal: number) => {
    if (fresh >= 0) return deal >> 1 === fresh;
    const unplayed = played.length < DEALS && !played.includes(deal);
    return unplayed || (played.length >= DEALS && deal !== last);
  };
  for (;;) {
    const number = 1000 + Math.floor(random() * NUMBERS);
    if (wanted(dealOf(number).deal)) return number;
  }
}

/** The link holds the game number only. The words travel in the sender's own chat. */
export const gameLink = (origin: string, number: number) => `${origin}/try#game=${number}`;

export function parseGame(hash: string): number | "bad" | null {
  const raw = new URLSearchParams(hash.replace(/^#/, "")).get("game");
  if (raw === null) return null;
  const n = Number(raw);
  return /^\d{4}$/.test(raw) && n >= 1000 && n < 1000 + NUMBERS ? n : "bad";
}
