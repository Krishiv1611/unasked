import type { Metadata } from "next";
import Link from "next/link";
import { RealOpenings } from "@/components/RealOpenings";
import { AttemptTable } from "@/components/AttemptTable";
import { FoolIt } from "@/components/FoolIt";
import { ResultsTable } from "@/components/ResultsTable";
import realMessages from "@/data/messages.json";
import realPairs from "@/data/attempt-messages.json";
import attempts from "@/data/attempts.json";
import saved from "@/data/results.json";
import { examples, REVIEW, SOURCE_LIST } from "@/lib/lesson";
import { openings } from "@/lib/openings";
import type { AttemptResults } from "@/lib/study/attempt";
import type { Results } from "@/lib/study/analysis";

/** Null until the study has run. */
const results = saved.pilot as Results | null;
const realAttempts = attempts as AttemptResults | null;

export const metadata: Metadata = {
  title: "About",
  description: "Why Unasked exists, what we know, and what we haven’t shown yet.",
};

export default function About() {
  return (
    <article className="narrow prose">
      <h1>“Step 2” tells you where. What happened there?</h1>
      <p>
        A classmate who gets a text about algebra can’t see the working on your desk.
        “I added a quarter of $60” tells them something even a precise step number leaves out.
        Unasked helps you write that sentence and ask for a hint.
      </p>
      <p><Link href="/try">Play the two-person game</Link>. You get a card saying how you went wrong, and a friend has to work it out from your message.</p>
      <p>For a class, there’s a <Link href="/pairs">15-minute activity to print</Link>, with a different problem and a follow-up for later.</p>

      <h2 id="real-attempts">What people taught us</h2>
      {realPairs && <p><Link className="go" href="/read">Read what they wrote. Can you tell?</Link></p>}
      {realAttempts ? <AttemptTable results={realAttempts} /> : (
        <p className="notice"><strong>25 adults took part on 28 December 2026.</strong> They can take their answers back until 7 pm India time, so what we found goes here after that.</p>
      )}
      <p>
        Adults tried the jacket problem alone. Anyone who got it wrong asked a friend for help in their own words, told us what they were
        really thinking, then wrote the message again with Unasked. <a href="/attempt-method.txt">Read the method and its log</a>, or
        the <a href="https://web.archive.org/web/20261228075205/https://unasked-zeta.vercel.app/attempt-method.txt">copy archived before the first answers reached us</a>.
      </p>

      <h2>Why it matters</h2>
      <p>
        <a href="https://cresst.org/wp-content/uploads/R627.pdf">UCLA researchers (Webb and others, 2004)</a> recorded seventh-graders working on
        percentages in groups. <strong>Of the 47 who needed help, 39 never asked a specific question.</strong> When students didn’t, the authors say,
        “groups had difficulty determining students’ areas of uncertainty”. A specific question isn’t quite the same as saying what you tried,
        but both give the other person somewhere to start.
      </p>
      <p>
        <a href="https://arxiv.org/abs/2609.28918">HelpCoach</a>, a 2026 preprint, is the closest earlier work. It helped 40 college
        students ask a chatbot more specific questions. We care about the person reading your message. Can they tell how to help?
      </p>

      <h2>What the word check can miss</h2>
      <p>If you write “I tried something”, it asks you what. Beyond that, it doesn’t decide whether you’ve said what you tried. We tested it on 40 new messages we wrote, and it was right on only 22. So it asks you instead. Only a person can judge the question.</p>
      <FoolIt />

      <h2>A number that didn’t hold up</h2>
      <p>
        We wanted to count how often real students say what they’ve tried when they ask a tutor. Two AI models sorted the chats, then a person
        checked 40 and agreed on only {openings?.personAgreed ?? 0}. We’d set the bar at 34, so we don’t use the number.
      </p>
      {openings && <details className="more"><summary>See what we counted, and why we dropped it</summary><RealOpenings data={openings} /></details>}

      <h2>Who wrote the examples</h2>
      <p>
        The six examples of working and their replies were written by {REVIEW.writtenBy}.{" "}
        {REVIEW.checkedByTeacher
          ? `They were checked by ${REVIEW.checkedByTeacher}.`
          : "A teacher has not checked them yet."}{" "}
        We wrote the opening conversation too. In the two-person game, we wrote the cards and you write the messages.
      </p>
      <p>
        {examples.filter((e) => e.source).length} of the {examples.length} jacket mistakes match one in <a href={SOURCE_LIST.url}>Eedi’s published list</a> ({SOURCE_LIST.licence}). The rest are our own guess.
        We haven’t matched the coding, physics or game examples to a source.
      </p>
      <details className="more">
        <summary>See where each one comes from</summary>
        <ul className="sources">
          {examples.map((e) => (
            <li key={e.id}><strong>{e.working}</strong><br />{e.source ? `Published, number ${e.source.id}: “${e.source.name}”` : "Our guess"}</li>
          ))}
        </ul>
      </details>

      <h2 id="stranger-test">What we haven’t tested</h2>
      {results && <ResultsTable results={results} />}
      {realMessages && !realPairs && <p><Link className="go" href="/read">Read the real messages and guess for yourself</Link></p>}
      <p>
        We don’t know if Unasked helps anyone learn maths, or helps students who stay quiet because asking feels risky.{" "}
        {!results && <>We also wrote a test of Unasked against a plain form with three blanks, and haven’t run it. <a href="/method.txt">That method is here</a>.</>}
      </p>

      <h2>How it works</h2>
      <p>
        Everything runs in your browser. A tab keeps your draft in case the page reloads, and forgets it when you close it. There is no sign-up and no AI model running here.
        The page also tells your browser to block background connections to any other site.
        An optional link shares only the jacket step. You decide where to paste the message.
        We used AI coding assistants to help build and test Unasked.
      </p>
    </article>
  );
}
