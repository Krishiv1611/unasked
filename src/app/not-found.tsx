import Link from "next/link";

export default function NotFound() {
  return (
    <div className="narrow">
      <h1>There’s no page here</h1>
      <p><Link href="/">Go to the start</Link> or <Link href="/ask">make a question</Link>.</p>
    </div>
  );
}
