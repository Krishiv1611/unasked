import { RequestDots } from "./RequestDots";
import { range, trusted, supports, type Openings } from "@/lib/openings";

const SOURCE = "https://huggingface.co/datasets/Eedi/Question-Anchored-Tutoring-Dialogues-2k";

/** The full account, on the About page. */
export function RealOpenings({ data: o }: { data: Openings }) {
  const rows: [string, number][] = [
    ["Said what they had tried or thought", o.T],
    ["Gave an answer, but not how they got it", o.A],
    ["Named the part they didn’t understand", o.S],
    ["Only said they needed help", o.V],
  ];
  const [low, high] = range(o.T, o.codable);
  // A person has checked it and disagreed too often, by the bar set beforehand.
  const failed: boolean = o.personChecked > 0 && !trusted(o);
  return (
    <>
      <h2 id="real-requests">How real students ask</h2>
      <p>
        We took {o.sampled} chats at random from <a href={SOURCE}>real conversations between students and human tutors</a> on a UK maths
        platform, released by Eedi. We counted what each student said before the tutor’s first maths question.
      </p>
      {failed && (
        <p className="notice">
          <strong>Don’t rely on these counts.</strong> Two AI models made them. A person then sorted {o.personChecked} of the same chats and gave the same
          answer to only {o.personAgreed}. Our bar was 85 in every 100. The person found more students who said what they had tried, so the AI probably missed some.
        </p>
      )}
      {!failed && <RequestDots data={o} />}
      <div className="table-wrap fits" tabIndex={0} role="region" aria-label="What students’ requests said">
        <table>
          <caption>What students’ requests said ({o.codable} chats we could count)</caption>
          <tbody>{rows.map(([label, n]) => <tr key={label}><th scope="row">{label}</th><td><strong>{n}</strong></td><td>{Math.round((100 * n) / o.codable)}%</td></tr>)}</tbody>
        </table>
      </div>
      {!failed && !supports(o) && <p><strong>This went against what we expected.</strong> Most requests already said what the student had tried.</p>}
      {!failed && <p>
        So <strong>{o.T} of {o.codable}</strong> said what they had tried. Across the part of the collection we drew from, that’s probably between {low} and {high} in every 100.
      </p>}
      <p>
        Read it with care. Eedi kept only chats with at least 20 messages that began before the student chose an answer, so some students
        may not have tried anything yet. Each chat was tied to a question, so the tutor may have seen it. This is one platform, and it isn’t texting a friend.
      </p>
      <p className="small">
        We wrote the <a href="/openings.txt">counting rules</a> before reading these chats. Two AI models sorted them separately and agreed on {o.modelsAgreed} of {o.sampled}. They are related models, so that proves less than it sounds.{" "}
        {o.personChecked > 0 ? `A person then sorted ${o.personChecked} without seeing the AI’s answers and matched ${o.personAgreed}.` : "A person hasn’t checked them yet."}{" "}
        We publish totals only, never a student’s words. Data: Zent, Smith and Woodhead (2025), <a href="https://arxiv.org/abs/2505.16931">paper</a>, CC BY-NC-SA 4.0.
      </p>
    </>
  );
}

/** One line for the opening. It appears only once a person has checked the counts and they support the point. */
export function RealOpeningsLine({ data: o }: { data: Openings | null }) {
  if (!trusted(o) || !supports(o)) return null;
  return (
    <>
    <RequestDots data={o} />
    <p>
      This isn’t only our example. Of {o.codable} real requests to online maths tutors, <strong>{o.T}</strong> said what the student had tried or thought.{" "}
      <a href="/about#real-requests">How we counted</a>
    </p>
    </>
  );
}
