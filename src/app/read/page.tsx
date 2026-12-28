import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReadReal } from "@/components/ReadReal";
import { CanYouTell } from "@/components/CanYouTell";
import pairs from "@/data/attempt-messages.json";
import saved from "@/data/messages.json";
import { MIN_PEOPLE } from "@/lib/study/attempt";
import type { RealPair } from "@/lib/study/attemptMessages";
import type { PublishedMessage } from "@/lib/study/published";

export const metadata: Metadata = { title: "Read the real messages", description: "Read what volunteers wrote in our test. Can you tell what each one was thinking?" };

/** There is no page until real people have written the messages. */
export default function Page() {
  const real = pairs as RealPair[] | null;
  if (real && real.length >= MIN_PEOPLE) return <CanYouTell pairs={real} />;
  const messages = saved as PublishedMessage[] | null;
  if (!messages?.length) notFound();
  return <ReadReal messages={messages} />;
}
