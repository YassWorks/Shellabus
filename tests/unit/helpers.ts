import { loadCourse } from "@/core/parse/course";
import type { Problem } from "@/core/problem";

const encoder = new TextEncoder();

export function filesOf(texts: Record<string, string>): Map<string, Uint8Array> {
  return new Map(Object.entries(texts).map(([path, text]) => [path, encoder.encode(text)]));
}

/** A small course without problems. Pass files to add or replace, or null to remove one. */
export function courseFiles(changes: Record<string, string | null> = {}) {
  const files: Record<string, string | null> = {
    "course.yaml": "format: 1\nid: demo\ntitle: Demo\ndescription: A demo.\n",
    "chapters/01-one/chapter.yaml": "title: One\n",
    "chapters/01-one/01-first/lesson.md": "---\ntitle: First\n---\n\nSome text.\n",
    ...changes,
  };
  return filesOf(
    Object.fromEntries(Object.entries(files).filter((entry) => entry[1] !== null)) as Record<
      string,
      string
    >,
  );
}

export const QUESTIONS = "chapters/01-one/01-first/questions.yaml";
export const LESSON = "chapters/01-one/01-first/lesson.md";

export async function loadQuestions(yaml: string) {
  const { course, problems } = await loadCourse(courseFiles({ [QUESTIONS]: yaml }));
  return { questions: course?.chapters[0]!.lessons[0]!.questions ?? [], problems };
}

export async function loadLesson(body: string, extra: Record<string, string> = {}) {
  return loadCourse(courseFiles({ [LESSON]: `---\ntitle: First\n---\n\n${body}`, ...extra }));
}

export const codes = (problems: Problem[]) => problems.map(({ code }) => code);
