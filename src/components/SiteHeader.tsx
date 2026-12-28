"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/ask", label: "Ask" },
  { href: "/try", label: "Play in pairs" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  const path = usePathname();
  // Study volunteers must not see the site first, so their pages carry no name and no links.
  if (path.startsWith("/study")) return null;
  return (
    <header className="site">
      <Link href="/" className="logo" aria-current={path === "/" ? "page" : undefined}>
        <span>unasked</span>
      </Link>
      <nav aria-label="Main">
        {links.map((l) => (
          <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
