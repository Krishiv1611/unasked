import { cardById } from "@/lib/study/cards";
import { verdict, type Cell, type Results } from "@/lib/study/analysis";

const show = (c: Cell | null) => (c ? `${c.hits} of ${c.scored}` : "No message");

export function ResultsTable({ results }: { results: Results }) {
  if (!results.complete) return (
    <div className="notice">
      <strong>{verdict(results)}</strong>
      <p>{results.writers} of 6 writers and {results.readers} of 3 readers responded. Both scorers labelled {results.agreement.of} of 36 replies.</p>
    </div>
  );
  const t = results.tally;
  return (
    <div className="results">
      <p><strong>{verdict(results)}</strong></p>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Results for each card">
        <table>
          <caption>First replies that were about the thought on the writer’s card</caption>
          <thead><tr><th scope="col">The thought on the card</th><th scope="col">Unasked</th><th scope="col">Plain form</th><th scope="col">Reached with</th></tr></thead>
          <tbody>
            {results.rows.map((r) => (
              <tr key={r.card}>
                <th scope="row">{cardById[r.card].scenario}{!r.listed && " *"}</th>
                <td>{show(r.U)}</td><td>{show(r.P)}</td><td>{r.outcome}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small">
        * Not among the examples Unasked offers. A card counts as reached when at least two of three helpers asked about the right thing.
        Unasked only: {t["unasked only"]}. Form only: {t["form only"]}. Both: {t.both}. Neither: {t.neither}. Incomplete: {t.incomplete}.
      </p>
      <p className="small">
        {results.writers} writers and {results.readers} readers, {results.ranOn}. First messages only: Unasked {results.firstRound.U.success} of {results.firstRound.U.of}, plain
        form {results.firstRound.P.success} of {results.firstRound.P.of}. The two scorers agreed on {results.agreement.agreed} of {results.agreement.of} replies.
        {" "}{results.agreement.unsettled} unresolved disagreements counted as unclear.
      </p>
    </div>
  );
}
