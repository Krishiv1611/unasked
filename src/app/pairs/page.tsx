import type { Metadata } from "next";
import Link from "next/link";
import { PrintButton } from "@/components/PrintButton";
import { grapes, tank } from "@/lib/pairs";

export const metadata: Metadata = {
  title: "Pair activity",
  description: "A 15-minute activity on paper. Two students get the same wrong answer for different reasons. Can a partner tell?",
};

const Lines = ({ n }: { n: number }) => <div className="write-lines" aria-hidden="true">{Array.from({ length: n }, (_, i) => <span key={i} />)}</div>;

export default function Pairs() {
  return (
    <div className="pairs">
      <section className="sheet">
        <h1>Can your partner tell what you tried?</h1>
        <p>For pairs, on paper, in about 15 minutes. Nobody needs a phone. It uses the same problem as the <Link href="/try">game on this site</Link>, so choose one or the other.</p>
        <PrintButton />
        <h2>Before you start</h2>
        <p>Print one card sheet for each pair and cut it in half. Give one card to each student, face down. Keep this page for yourself.</p>
        <h2>Run it</h2>
        <ol className="numbered">
          <li><strong>Write (4 minutes).</strong> Each student reads their own card and writes a message asking for a hint. They don’t show the card.</li>
          <li><strong>Swap messages (3 minutes).</strong> Fold the card back so only the message shows, then swap. Each student writes the first question they’d ask back. No explaining and no solving yet.</li>
          <li><strong>Unfold (4 minutes).</strong> Read both cards together. You both got 36. Did your partner’s question match what you were thinking?</li>
          <li><strong>Change one sentence (4 minutes).</strong> If the question missed, change one sentence of the message and ask again. Then solve the problem together.</li>
        </ol>
        <h2>What to listen for</h2>
        <table className="plain">
          <thead><tr><th scope="col">Card</th><th scope="col">A question that fits</th></tr></thead>
          <tbody>
            {grapes.cards.map((c) => <tr key={c.id}><th scope="row">{c.id}</th><td>{c.listenFor}</td></tr>)}
            <tr><th scope="row">Later</th><td>{tank.listenFor}</td></tr>
          </tbody>
        </table>
        <p>“Can you show me your working?” is a fair thing to ask, but both students wrote 12 × 3. It won’t tell you which card they had.</p>
        <p>Answers: she started with {grapes.answer} grapes, and the tank holds {tank.answer} litres.</p>
        <h2>A week or so later</h2>
        <p>Hand out the last sheet with no reminder of what makes a good message. Compare the two messages each student wrote. Is the second one easier to answer?</p>
        <p className="small">We wrote this activity. No teacher has checked it and no class has tried it yet, so treat it as something to try out.</p>
      </section>

      <section className="sheet cards-sheet" aria-label="Card sheet, one for each pair">
        {grapes.cards.map((c) => (
          <article key={c.id} className="half">
            <div className="fold">
              <h2>Card {c.id}. Keep this part hidden.</h2>
              <p className="problem">{grapes.problem}</p>
              <p className="scrap">{c.thought}</p>
              <p>It’s wrong, and you can’t see why.</p>
            </div>
            <div>
              <h3>Ask your partner for a hint. Tell them you got 36.</h3>
              <Lines n={4} />
              <h3>Partner: what’s the first question you’d ask back?</h3>
              <Lines n={2} />
            </div>
          </article>
        ))}
      </section>

      <section className="sheet">
        <h2>Ask for a hint</h2>
        <p className="problem">{tank.problem}</p>
        <p className="scrap">{tank.thought}</p>
        <h3>Write a message to a classmate who can’t see your page.</h3>
        <Lines n={6} />
        <h3>Classmate: what’s the first question you’d ask back?</h3>
        <Lines n={3} />
      </section>
    </div>
  );
}
