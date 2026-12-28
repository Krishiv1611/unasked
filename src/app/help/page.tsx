import type { Metadata } from "next";
import { HelperView } from "@/components/HelperView";

export const metadata: Metadata = { title: "Help with a step", description: "The worked steps, opened where your classmate got lost." };

export default function Page() {
  return <HelperView />;
}
