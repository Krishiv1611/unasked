"use client";

export function PrintButton() {
  return <button type="button" className="go no-print" onClick={() => window.print()}>Print the sheets</button>;
}
