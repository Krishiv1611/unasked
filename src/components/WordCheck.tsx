import type { PartId, PartResult } from "@/lib/parts";

const copy: Record<PartId, { yes: string; no: string }> = {
  place: { yes: "Says where", no: "We can’t see where you got lost" },
  // Asked, never judged. In our own test the words alone told us right only 22 times in 40 (tests/word-check-set.ts).
  attempt: { yes: "Is this what you tried or thought? Would a friend know what you did?", no: "Does it say what you tried or thought? If a classmate with a different mistake could send the same words, add yours" },
  request: { yes: "Asks for something", no: "We can’t see what you’re asking for" },
};

/** Not knowing is a fine thing to send, but it isn't saying what you tried. */
const unsure: Record<PartId, string> = {
  place: "Says you’re not sure where. That’s fine to send",
  attempt: "Says you don’t have an idea yet. If you tried anything at all, add it",
  request: "",
};

/** Shows which of the three parts the words seem to contain, and which sentence we went by. */
export function WordCheck({ parts, english = true }: { parts: PartResult[]; english?: boolean }) {
  if (!english) {
    return (
      <div className="check">
        <p>We can’t check this wording. We only know common English words. Look for yourself: does it say where you got lost, what you tried, and what you want to know?</p>
      </div>
    );
  }
  return (
    <div className="check">
      <ul>
        {parts.map((p) => (
          <li key={p.id} data-found={p.found} data-vague={p.vague || undefined} data-unsure={p.unsure || undefined} data-asks={(p.id === "attempt" && !p.vague && !p.unsure) || undefined}>
            <span className="tick" aria-hidden="true">{p.vague || p.unsure ? "~" : p.id === "attempt" ? "?" : p.found ? "✓" : "○"}</span>
            <span>
              {p.unsure ? unsure[p.id] : p.vague ? "Says you tried, but not what. Name a number, a word or what you did" : p.found ? copy[p.id].yes : copy[p.id].no}
              {p.evidence && <q>{p.evidence}</q>}
            </span>
          </li>
        ))}
      </ul>
      <p className="small">This only looks for certain words, so it can miss things. It can’t tell whether your maths is right.</p>
    </div>
  );
}
