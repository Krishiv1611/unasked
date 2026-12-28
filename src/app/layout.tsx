import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk, Kalam } from "next/font/google";
import { EarlyTaps } from "@/components/EarlyTaps";
import { SiteHeader } from "@/components/SiteHeader";
import { EARLY_SCRIPT } from "@/lib/early";
import "@/styles/global.css";

const sans = Familjen_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-sans", display: "swap" });
const hand = Kalam({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-hand", display: "swap" });

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

const description =
  "Two students got the same wrong answer and sent the same message. They need different help. Unasked helps you write the sentence that shows which.";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "Unasked: ask a question someone can answer", template: "%s | Unasked" },
  description,
  openGraph: { title: "Same answer. Different help.", description, type: "website" },
};

export const viewport: Viewport = { themeColor: "#fbfcff", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${hand.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: EARLY_SCRIPT }} />
        <a className="skip" href="#main">Skip to the page</a>
        <SiteHeader />
        <p className="waiting notice" role="status">Still loading. If nothing changes, this browser may be too old. Try another phone or a computer.</p>
        <noscript><p className="notice">This page needs JavaScript. Turn it on, or open the link on another phone or a computer.</p></noscript>
        <main id="main">{children}</main>
        <EarlyTaps />
      </body>
    </html>
  );
}
