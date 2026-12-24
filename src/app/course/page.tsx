import type { Metadata } from "next";
import { Overview } from "@/components/course/overview";

export const metadata: Metadata = { title: "Course" };

export default function CoursePage() {
  return <Overview />;
}
