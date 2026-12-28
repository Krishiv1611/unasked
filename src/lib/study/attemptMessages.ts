/** What real stuck people wrote, for the site. No ids, answers or reasons, and a person reads every one before it is saved. */
import { MIN_PEOPLE, type AttemptCode } from "./attempt";
import { shuffled } from "./codes";

export interface RealPair { first: string; thought: string; second: string }

/** Everyone we compared, not the best ones. Nothing when there were too few to compare. */
export function toPublishPairs(attempts: AttemptCode[]): RealPair[] {
  const compared = attempts
    .filter((a) => !a.right && a.first.trim() && a.thought.trim() && a.second.trim())
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  if (compared.length < MIN_PEOPLE) return [];
  return shuffled(compared, "site").map(({ first, thought, second }) => ({ first, thought, second }));
}
