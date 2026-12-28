/** What one student is picturing, drawn. Every drawing shows their idea, not the right answer. */
const T = ({ x, y, className, children }: { x: number; y: number; className?: string; children: React.ReactNode }) => (
  <text x={x} y={y} textAnchor="middle" className={className}>{children}</text>
);

const drawings: Record<string, React.ReactNode> = {
  "quarter-back": (
    <>
      <rect x="20" y="42" width="192" height="44" className="ink" /><T x={116} y={70}>$60</T>
      <g className="slide-in"><rect x="212" y="42" width="48" height="44" className="mark" /><T x={236} y={70}>+$15</T></g>
      <g className="later"><path d="M20 98 v8 h240 v-8" className="line" /><T x={140} y={136} className="big">$75</T></g>
    </>
  ),
  "percent-as-dollars": (
    <>
      <rect x="30" y="42" width="180" height="44" className="mark" />
      <g className="drop-off"><rect x="210" y="42" width="60" height="44" className="ink faint" /><T x={240} y={70}>−25%</T></g>
      <g className="turn-out"><T x={120} y={71} className="big">75%</T></g>
      <g className="later"><T x={120} y={71} className="big">$75</T></g>
    </>
  ),
  "equals-adds": (
    <>
      <path d="M110 28 v98 h80 v-98" className="line" /><T x={150} y={144}>total</T>
      {[1, 2, 3].map((n) => <g key={n} className={`fall fall-${n}`}><rect x="118" y={126 - n * 30} width="64" height="26" rx="4" className="mark" /><T x={150} y={145 - n * 30}>{n}</T></g>)}
    </>
  ),
  "loop-once": (
    <>
      {[1, 2, 3].map((n) => <g key={n} className={n === 3 ? "" : "pass-by"}><rect x={n * 80 - 28} y="70" width="56" height="44" rx="4" className={n === 3 ? "mark" : "ink"} /><T x={n * 80} y={99}>{n}</T></g>)}
      <path d="M22 88 C 50 6, 200 6, 236 62" pathLength="1" className="line draw" /><path d="M224 56 L237 64 L240 49" className="line later" />
    </>
  ),
  "speed-is-acceleration": (
    <>
      <line x1="150" y1="140" x2="150" y2="50" className="line dash" />
      <g className="rise"><circle cx="150" cy="40" r="15" className="mark" /></g>
      <g className="later"><T x={70} y={46}>speed 0</T><T x={232} y={46}>so change 0</T></g>
    </>
  ),
  "push-cancels": (
    <>
      <circle cx="150" cy="75" r="17" className="mark" />
      <g className="grow-up"><path d="M150 52 V16 M142 26 L150 14 L158 26" className="line" /></g>
      <g className="grow-down"><path d="M150 98 V134 M142 124 L150 136 L158 124" className="line" /></g>
      <g className="later"><T x={214} y={32}>my push</T><T x={214} y={130}>gravity</T></g>
    </>
  ),
};

export const pictured = Object.keys(drawings);

export function Picture({ id, caption }: { id: string; caption: string }) {
  return (
    <figure className="picture">
      <svg viewBox="0 0 300 150" aria-hidden="true">{drawings[id]}</svg>
      <figcaption><strong>What they’re picturing:</strong> {caption}</figcaption>
    </figure>
  );
}
