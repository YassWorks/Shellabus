"use client";

import { createContext, use } from "react";
import type { Course } from "@/core/course";

/** The course whose content is being shown. Images and embeds are looked up in it. */
export const CourseContext = createContext<Pick<Course, "id" | "language" | "direction">>({
  id: "",
  language: "en",
  direction: "ltr",
});

export const useCourse = () => use(CourseContext);
