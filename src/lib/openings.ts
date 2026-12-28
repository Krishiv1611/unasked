/** Counts from real tutoring chats. Totals only: no student's words are ever stored here. */
import saved from "@/data/openings.json";

export interface Openings {
  sampled: number;
  codable: number;
  T: number;
  A: number;
  S: number;
  V: number;
  X: number;
  modelsAgreed: number;
  /** Zero until a person has coded some of them without seeing the AI codes. */
  personChecked: number;
  personAgreed: number;
}

export const openings = saved as Openings | null;

/** Set before the counts were known: a person must match at least 34 of 40 before the number leaves the About page. */
export function trusted(o: Openings | null): o is Openings {
  return o !== null && o.personChecked >= 40 && o.personAgreed / o.personChecked >= 0.85;
}

/** Also set in advance: if half or more say what they tried, the number doesn't support our case, so it isn't used to make it. */
export function supports(o: Openings): boolean {
  return o.T / o.codable < 0.5;
}

export function sums(o: Openings): boolean {
  return o.T + o.A + o.S + o.V === o.codable && o.codable + o.X === o.sampled && o.modelsAgreed <= o.sampled && o.personAgreed <= o.personChecked;
}

/** Wilson 95% interval, as whole numbers out of 100. */
export function range(k: number, n: number): [number, number] {
  const z = 1.96, p = k / n, d = 1 + (z * z) / n;
  const mid = (p + (z * z) / (2 * n)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.round(100 * (mid - half)), Math.round(100 * (mid + half))];
}
