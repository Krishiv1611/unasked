import type { Metadata } from "next";

/** Study pages are reached only by a link from the person running it. */
const title = "A short message test";
const description = "Takes a few minutes. No sign-up.";

// Chat apps preview links, and the site's own preview would give the idea away. So this one is plain, with no image.
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  robots: { index: false, follow: false },
  openGraph: { title, description, images: [] },
  twitter: { card: "summary", title, description, images: [] },
};

export default function StudyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
