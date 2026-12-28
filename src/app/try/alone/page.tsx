import type { Metadata } from "next";
import { LastTry } from "@/components/LastTry";

export const metadata: Metadata = { title: "Practise alone", description: "Write a question with no prompts and see what a friend can find in it." };

export default function Page() {
  return <LastTry />;
}
