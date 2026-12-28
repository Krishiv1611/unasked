import { AttemptPicture } from "./AttemptPicture";
import { attemptVerdict, type AttemptResults } from "@/lib/study/attempt";

export function AttemptTable({ results: r }: { results: AttemptResults }) {
  const m = r.messages;
  const stuck = r.people - r.right;
  return (
    <div className="results">
      <p>
        {r.people} adults tried the jacket problem alone. <strong>{stuck} didn’t get it.</strong>
        {r.noAnswer > 0 && ` ${r.noAnswer} of them gave no answer.`}
      </p>
      {r.wrong.length > 0 && (
        <p>Wrong answers: {r.wrong.map((w) => `$${w.answer} (${w.people})`).join(", ")}.</p>
      )}
      {r.unreported ? (
        <>
          <p>
            {r.unreported.people} of them wrote to a friend twice: in their own words, then with Unasked. <strong>{r.unreported.send.second} would send the one
            they wrote with Unasked,</strong> and {r.unreported.send.first} their own. That says which they liked, not which works better.
          </p>
          <p>
            Then we read what they wrote. <strong>Not one described what they had done with the numbers, even when we asked in private.</strong> We noticed
            this afterwards, so it’s an observation, not a test. Our own page also said “I guessed” was a fine answer, and three people wrote exactly that. Others told us:
          </p>
          <ul className="heard">
            <li>“idk maybe i was right”</li>
            <li>“I just forgot the algebra”</li>
            <li>“i just guessed it as i wanst able to understaand”</li>
          </ul>
          <p>
            We’d built a way to say your thinking. They couldn’t find it yet. So the same day we added <strong>Help me find it</strong>, which starts with the
            numbers you used. <a href="/ask">Try it</a>. We haven’t tested that part with anyone.
          </p>
          <p>
            We asked people to judge which messages were clearer as well. We don’t trust that comparison enough to call it a result.{" "}
            <a href="/attempt-method.txt">The full account is in our log</a>.
          </p>
        </>
      ) : attemptVerdict(r).map((line) => <p key={line}><strong>{line}</strong></p>)}
      {m && (
        <>
          <AttemptPicture messages={m} />
          <div className="table-wrap fits" tabIndex={0} role="region" aria-label="First and second messages compared">
            <table>
              <caption>The same {m.people} people, before and with Unasked</caption>
              <thead><tr><th scope="col">The message</th><th scope="col">Their own words</th><th scope="col">With Unasked</th></tr></thead>
              <tbody>
                <tr><th scope="row">Matched what they were really thinking</th><td>{m.matchFirst}</td><td>{m.matchSecond}</td></tr>
                <tr><th scope="row">Said what they had tried or thought</th><td>{m.triedFirst}</td><td>{m.triedSecond}</td></tr>
                <tr><th scope="row">The one they’d really send ({m.send.neither} said neither)</th><td>{m.send.first}</td><td>{m.send.second}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="small">
            Unasked asks people what they tried, so a rise in that row is partly built in. The second message also came after practice and after
            seeing the steps. Two people sorted the messages without being told which came first, and gave the same code to {m.sameCode} of {m.coded}.
            {m.unsettled > 0 && ` They couldn’t settle ${m.unsettled}, which count as no.`}
          </p>
        </>
      )}
      <p className="small">Run on {r.ranOn}, with adults we know.</p>
    </div>
  );
}
