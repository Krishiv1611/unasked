/** The optional link. It holds the lesson and step, and nothing the student wrote. */
import { jacket } from "./lesson";

export function helperLink(origin: string, step: number): string {
  return `${origin}/help#lesson=${jacket.id}&step=${step}`;
}

export function parseHelperHash(hash: string): { step: number } | null {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  const step = Number(q.get("step"));
  if (q.get("lesson") !== jacket.id || !jacket.steps.some((s) => s.n === step)) return null;
  return { step };
}
