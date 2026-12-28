import type { Metadata } from "next";
import { Ask } from "@/components/Ask";

export const metadata: Metadata = { title: "Make my question", description: "Point at the step, say what you tried, and copy a question a classmate can act on." };

export default function Page() {
  return <Ask />;
}
