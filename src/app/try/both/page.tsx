import type { Metadata } from "next";
import { AskBoth } from "@/components/AskBoth";

export const metadata: Metadata = {
  title: "Ask both",
  description: "Two classmates sent the same calculation. What would you ask them?",
};

export default function Page() {
  return <AskBoth />;
}
