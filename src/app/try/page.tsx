import type { Metadata } from "next";
import { PairGame } from "@/components/PairGame";

export const metadata: Metadata = { title: "Can they tell?", description: "A game for two. Same wrong answer, different thoughts. Can your friend tell which one you had?" };

export default function Page() {
  return <PairGame />;
}
