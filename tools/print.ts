import type { Course, Lesson } from "@/core/course";
import { definitionFor } from "@/questions/registry";

/**
 * A seed made from the ID of the question. It is the same for the reader file and the answer key,
 * and differs between questions, so the position of the right answer follows no pattern.
 */
function seedFor({ id }: Lesson, index: number): number {
  let hash = 0x811c9dc5;
  for (const char of `${id}#${index + 1}`) {
    hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193);
  }
  return hash >>> 0;
}

const withoutFrontMatter = (markdown: string) => markdown.replace(/^---[\s\S]*?\n---[ \t]*\n?/, "");

/** Prints the lessons with these IDs. */
export type Printer = (course: Course, lessons: Set<string>) => string;

/** The course as a learner sees it, in one file, without answers, hints or explanations. */
export const printReader: Printer = (course, lessons) =>
  print(course, lessons, course.description, (lesson) => [
    withoutFrontMatter(lesson.markdown).trim(),
    ...lesson.questions.flatMap((question, i) => [
      questionHeading(lesson, i),
      ...(question.prompt ? [question.prompt.trim()] : []),
      definitionFor(question.type).print(question, seedFor(lesson, i)).question,
    ]),
  ]);

/** The answer key for the reader file. */
export const printAnswers: Printer = (course, lessons) =>
  print(course, lessons, "Answer key. Do not show this to the reader.", (lesson) =>
    lesson.questions.flatMap((question, i) => [
      questionHeading(lesson, i),
      definitionFor(question.type).print(question, seedFor(lesson, i)).answer,
      ...(question.explanation ? [`Explanation: ${question.explanation.trim()}`] : []),
    ]),
  );

const questionHeading = ({ id }: Lesson, index: number) =>
  `### Question ${index + 1} (\`${id}#${index + 1}\`)`;

function print(
  course: Course,
  chosen: Set<string>,
  intro: string,
  body: (lesson: Lesson) => string[],
): string {
  const blocks = [`# ${course.title}`, intro.trim()];
  course.chapters.forEach((chapter, c) => {
    if (!chapter.lessons.some(({ id }) => chosen.has(id))) return;
    blocks.push(`# Chapter ${c + 1}: ${chapter.title}`);
    if (chapter.description) blocks.push(chapter.description.trim());
    chapter.lessons.forEach((lesson, l) => {
      if (!chosen.has(lesson.id)) return;
      blocks.push(`## Lesson ${c + 1}.${l + 1}: ${lesson.title} (\`${lesson.id}\`)`);
      blocks.push(...body(lesson).filter(Boolean));
    });
  });
  return `${blocks.join("\n\n")}\n`;
}
