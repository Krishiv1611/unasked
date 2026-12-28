/** One line for each person: their first message on the left, the one with Unasked on the right. */
interface Counts { people: number; matchFirst: number; gained: number; lost: number }

export function groups(m: Counts): { both: number; gained: number; lost: number; neither: number } {
  const both = m.matchFirst - m.lost;
  return { both, gained: m.gained, lost: m.lost, neither: m.people - both - m.gained - m.lost };
}

export function AttemptPicture({ messages }: { messages: Counts & { matchSecond: number } }) {
  const g = groups(messages);
  const people = [
    ...Array.from({ length: g.gained }, () => [false, true]),
    ...Array.from({ length: g.both }, () => [true, true]),
    ...Array.from({ length: g.neither }, () => [false, false]),
    ...Array.from({ length: g.lost }, () => [true, false]),
  ];
  return (
    <figure className="pair-picture">
      <div aria-hidden="true">
        <p className="pair-ends"><span>Their own words</span><span>With Unasked</span></p>
        {people.map(([before, after], i) => (
          <p key={i} className="pair-person"><i data-clear={before || undefined} /><i data-clear={after || undefined} /></p>
        ))}
      </div>
      <figcaption>Each line is one person. Yellow means a friend would learn what they were really thinking.</figcaption>
    </figure>
  );
}
