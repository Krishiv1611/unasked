"use client";

import { useState } from "react";
import type { Openings } from "@/lib/openings";

/** Fixed, mixed-up places, so the few aren't bunched together. Any step works that shares no factor with the total. */
export function mix(total: number): number[] {
  const share = (a: number, b: number): number => (b ? share(b, a % b) : a);
  let step = Math.floor(total * 0.38) + 1;
  while (share(step, total) !== 1) step++;
  return Array.from({ length: total }, (_, i) => (i * step + 17) % total);
}

/** One dot for every request we counted. Press, and only the ones that said what they tried stay lit. */
export function RequestDots({ data: o }: { data: Openings }) {
  const [lit, setLit] = useState(false);
  const said = new Set(mix(o.codable).slice(0, o.T));
  return (
    <figure className="dots" data-lit={lit || undefined}>
      <div aria-hidden="true">{Array.from({ length: o.codable }, (_, i) => <i key={i} data-said={said.has(i) || undefined} style={{ transitionDelay: `${i * 4}ms` }} />)}</div>
      <figcaption>
        <p role="status">{lit ? <><strong>{o.T} of {o.codable}.</strong> The other {o.codable - o.T} didn’t say.</> : `Each dot is a real student asking a tutor for help. There are ${o.codable}, in no special order.`}</p>
        <button type="button" className="go" aria-pressed={lit} onClick={() => setLit(!lit)}>{lit ? "Show them all again" : "Who said what they tried?"}</button>
      </figcaption>
    </figure>
  );
}
