import type { Question } from "@/questions/registry";

/** Every file of a course by its path from the course root, with `/` as the separator. */
export type CourseFiles = ReadonlyMap<string, Uint8Array>;

export interface Lesson {
  /** `chapter/lesson`, without the ordering numbers. */
  id: string;
  title: string;
  minutes?: number;
  /** The whole `lesson.md`, front matter included. */
  markdown: string;
  questions: Question[];
}

export interface Chapter {
  id: string;
  title: string;
  description?: string;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  version?: string;
  author?: string;
  language: string;
  direction: "ltr" | "rtl";
  cover?: string;
  chapters: Chapter[];
}

export const lessonsOf = (course: Pick<Course, "chapters">): Lesson[] =>
  course.chapters.flatMap(({ lessons }) => lessons);

export interface Completion {
  done: number;
  total: number;
  percent: number;
}

/** How much of a list of lessons is complete. IDs that no longer exist are ignored. */
export function completionOf(lessons: Lesson[], completed: Iterable<string>): Completion {
  const ids = new Set(completed);
  const done = lessons.filter(({ id }) => ids.has(id)).length;
  const total = lessons.length;
  return { done, total, percent: total === 0 ? 0 : Math.floor((done / total) * 100) };
}

export type Milestone = "lesson" | "chapter" | "course";

/** The biggest thing that finishing this lesson completes for the first time, if anything. */
export function milestoneFor(
  course: Course,
  completed: string[],
  lessonId: string,
): Milestone | undefined {
  if (completed.includes(lessonId)) return undefined;
  const isDone = ({ id }: Lesson) => id === lessonId || completed.includes(id);
  if (lessonsOf(course).every(isDone)) return "course";
  const chapter = course.chapters.find(({ lessons }) => lessons.some(({ id }) => id === lessonId));
  return chapter?.lessons.every(isDone) ? "chapter" : "lesson";
}

/** Where opening a course leads: the last lesson, else the first open one, else the first. */
export function resumeLesson(
  course: Course,
  { last, completed }: { last?: string; completed: string[] },
): Lesson | undefined {
  const lessons = lessonsOf(course);
  return (
    lessons.find(({ id }) => id === last) ??
    lessons.find(({ id }) => !completed.includes(id)) ??
    lessons[0]
  );
}
