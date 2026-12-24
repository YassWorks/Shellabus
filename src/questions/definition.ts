import type { z } from "zod";
import { normalizeAnswer } from "@/core/grade/compare";
import type { Severity } from "@/core/problem";
import { text } from "@/core/schema/scalars";

export interface Grade {
  correct: boolean;
  /** Whether each part is right, in the order the question's own component defines. */
  parts: boolean[];
}

/** A problem the schema cannot express. `path` points at the YAML value inside the question. */
export interface Finding {
  code: string;
  severity: Severity;
  path: (string | number)[];
  message: string;
  fix: string;
}

export interface MarkdownField {
  path: (string | number)[];
  text: string;
}

export interface QuestionBase {
  type: string;
  prompt?: string;
  hint?: string;
  explanation?: string;
}

/**
 * Everything the app and the course tool need to know about a question type, except how it looks.
 * Answers are plain data. Everything shuffled depends only on `seed`.
 */
export interface QuestionDefinition<Q extends QuestionBase, A> {
  type: Q["type"];
  schema: z.ZodType<Q>;
  /** Markdown texts besides the prompt, hint and explanation. */
  markdown(question: Q): MarkdownField[];
  review(question: Q): Finding[];
  emptyAnswer(question: Q): A;
  /** Whether there is enough of an answer to check. */
  isAnswered(question: Q, answer: A): boolean;
  /** Why an answer cannot be graded yet, such as an unfinished calculation. */
  obstacle?(question: Q, answer: A): string | undefined;
  grade(question: Q, answer: A): Grade;
  /** The question without its answer, and the answer, as text for a reader outside the app. */
  print(question: Q, seed: number): { question: string; answer: string };
}

export const sharedFields = {
  prompt: text().meta({ description: "The question, in markdown." }),
  hint: text().optional().meta({ description: "Help the learner can ask for before checking." }),
  explanation: text()
    .optional()
    .meta({ description: "Why the answer is right and the tempting mistake is wrong." }),
};

export function gradeParts(parts: boolean[]): Grade {
  return { correct: parts.every(Boolean), parts };
}

/** Index of each value that already appeared earlier in the list. Capitals count: `-p`, `-P`. */
export function repeats(values: string[]): number[] {
  const seen = new Set<string>();
  return values.flatMap((value, i) => {
    const key = normalizeAnswer(value, true);
    if (seen.has(key)) return [i];
    seen.add(key);
    return [];
  });
}

export const letter = (index: number) => String.fromCharCode(65 + index);

/** `marker text`, with later lines indented so that they stay inside the list item. */
export function listItem(marker: string, content: string): string {
  return `${marker} ${content.trim().replaceAll("\n", `\n${" ".repeat(marker.length + 1)}`)}`;
}
