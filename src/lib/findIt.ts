/**
 * Helps someone find what they did. None of the 15 stuck volunteers in our study could describe it, even in private.
 * It only offers things people do with the numbers they pick, and never points at the right method.
 */

/** The numbers in a problem, as written, once each. */
export function numbersIn(problem: string): string[] {
  const found = problem.match(/[$£€₹]?\d+(?:,\d{3})*(?:\.\d+)?%?/g) ?? [];
  return [...new Set(found)].slice(0, 8);
}

/** Things a person might have done with one or two numbers. Each finishes a sentence that starts with "I". */
export function movesFor(picked: string[]): string[] {
  const [a, b] = picked;
  if (a === undefined) return [];
  if (b === undefined) return a.endsWith("%") ? [`took ${a} away from 100%`, `used ${a} as if it were an ordinary number`] : [`thought ${a} was already the answer`, `didn't know what to do with ${a}`];
  const percent = [a, b].find((n) => n.endsWith("%"));
  const amount = [a, b].find((n) => !n.endsWith("%"));
  if (percent && amount) return [`took ${percent} of ${amount} and added it on`, `took ${percent} of ${amount} and took it away`, `added ${percent.slice(0, -1)} to ${amount}`, `took ${percent.slice(0, -1)} away from ${amount}`];
  return [`added ${a} and ${b}`, `took ${b} away from ${a}`, `multiplied ${a} by ${b}`, `divided ${a} by ${b}`];
}

export const GUESSED = "I guessed. I couldn't see what to do first.";

export function sayIt(move: string, result: string): string {
  const did = move.trim().replace(/^i\s+/i, "").replace(/[.\s]+$/, "");
  const got = result.trim().replace(/[.\s]+$/, "");
  return `I ${did}.${got ? ` I got ${got}.` : ""}`;
}
