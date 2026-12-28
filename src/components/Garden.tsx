import { garden, type Side } from "@/lib/garden";
import styles from "./Garden.module.css";

export function Garden({ side }: { side: Side }) {
  const { fence, ground } = garden(side);
  const size = side * 20;
  const viewBox = `-5 -5 ${size + 10} ${size + 10}`;
  return (
    <div className={styles.comparison}>
      <figure>
        <svg aria-hidden="true" viewBox={viewBox}>
          <rect width={size} height={size} fill="var(--paper)" />
          {[0, 90, 180, 270].map((angle) => (
            <g key={angle} transform={`rotate(${angle} ${size / 2} ${size / 2})`}>
              {Array.from({ length: side }, (_, i) => (
                <g key={i} transform={`translate(${20 * i} 0)`}>
                  <path data-edge="" d="M0 0 H20" stroke="var(--pen)" strokeWidth="3" />
                  <circle r="2.8" fill="var(--ink)" />
                </g>
              ))}
            </g>
          ))}
        </svg>
        <figcaption>Ari counted {fence} m of fence.</figcaption>
      </figure>
      <figure>
        <svg aria-hidden="true" viewBox={viewBox}>
          {Array.from({ length: ground }, (_, i) => (
            <rect key={i} data-tile="" x={(i % side) * 20} y={Math.floor(i / side) * 20}
              width="20" height="20" fill="var(--marker)" stroke="var(--ink)" strokeWidth="1" />
          ))}
        </svg>
        <figcaption>Bea counted {ground} m² of ground.</figcaption>
      </figure>
      {side === 4 && <p>Same number, different units.</p>}
    </div>
  );
}
