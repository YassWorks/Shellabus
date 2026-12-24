import type { Metadata } from "next";
import { LearnScreen } from "@/components/learn/learn-screen";

export const metadata: Metadata = { title: "Lesson" };

export default function LearnPage() {
  return <LearnScreen />;
}
