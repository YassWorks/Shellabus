import { z } from "zod";
import { matchesAny } from "@/core/grade/compare";
import { shuffledIndices } from "@/core/grade/shuffle";
import { extractBlanks, splitOnBlanks } from "@/core/markdown/blanks";
import { countReachableBlanks } from "@/core/markdown/reachable";
import { bool, problemText, strict, text } from "@/core/schema/scalars";
import { gradeParts, sharedFields, type QuestionDefinition } from "../definition";

const schema = strict({
  type: z.literal("blanks"),
  ...sharedFields,
  prompt: sharedFields.prompt.optional(),
  text: text()
    .superRefine((value, context) => {
      const { blanks, problems } = extractBlanks(value);
      const fix = "Write blanks as `{{answer}}` or `{{answer|other answer}}`, and `\\{{` for text.";
      for (const problem of problems) {
        context.addIssue({ code: "custom", message: problemText(problem, fix) });
      }
      if (blanks.length === 0 && problems.length === 0) {
        context.addIssue({
          code: "custom",
          message: problemText("This text has no blanks.", "Mark at least one as `{{answer}}`."),
        });
      }
    })
    .meta({ description: "Markdown with blanks such as `{{80}}` or `{{80|eighty}}`. Use `|`." }),
  bank: z
    .array(text())
    .optional()
    .meta({ description: "Wrong words. The learner then picks from a bank instead of typing." }),
  caseSensitive: bool().default(false),
});

export type BlanksQuestion = z.output<typeof schema>;
/** What is in each blank, in order. An empty string is an empty blank. */
export type BlanksAnswer = string[];

/** The words on offer: the first accepted answer of every blank, plus the wrong ones. */
export function bankWords({ text, bank = [] }: BlanksQuestion, seed: number): string[] {
  const words = [...extractBlanks(text).blanks.map(([answer]) => answer!), ...bank];
  return shuffledIndices(words.length, seed).map((i) => words[i]!);
}

export const blanks: QuestionDefinition<BlanksQuestion, BlanksAnswer> = {
  type: "blanks",
  schema,
  markdown: ({ text }) => [{ path: ["text"], text: extractBlanks(text).markdown }],
  review: ({ text, bank = [], caseSensitive }) => {
    const extracted = extractBlanks(text);
    const accepted = extracted.blanks.flat();
    const reachable = countReachableBlanks(extracted);
    return [
      ...(reachable < extracted.blanks.length
        ? [
            {
              code: "blank-misplaced",
              severity: "error" as const,
              path: ["text"],
              message:
                "A blank sits where no input can go, such as a link, a formula or a diagram.",
              fix: "Move it into a paragraph, list, table or code block.",
            },
          ]
        : []),
      ...bank.flatMap((word, i) =>
        matchesAny(word, accepted, caseSensitive)
          ? [
              {
                code: "bank-answer",
                severity: "error" as const,
                path: ["bank", i],
                message: `\`${word}\` is listed as a wrong word, but it is also a correct answer.`,
                fix: "Remove it. The bank already holds every correct answer.",
              },
            ]
          : [],
      ),
    ];
  },
  emptyAnswer: ({ text }) => extractBlanks(text).blanks.map(() => ""),
  isAnswered: (_, answer) => answer.every((value) => value.trim() !== ""),
  grade: ({ text, caseSensitive }, answer) =>
    gradeParts(
      extractBlanks(text).blanks.map((accepted, i) =>
        matchesAny(answer[i] ?? "", accepted, caseSensitive),
      ),
    ),
  print: (question, seed) => {
    const extracted = extractBlanks(question.text);
    const numbered = splitOnBlanks(extracted.markdown, extracted)
      .map((part) => (typeof part === "number" ? `[blank ${part + 1}]` : part))
      .join("");
    const words = question.bank ? bankWords(question, seed) : [];
    return {
      question: [
        "Fill in the blanks.",
        "",
        numbered.trim(),
        ...(words.length > 0 ? ["", `Words to choose from: ${words.join(" / ")}`] : []),
      ].join("\n"),
      answer: extracted.blanks
        .map((answers, i) => `- Blank ${i + 1}: ${answers.join(" or ")}`)
        .join("\n"),
    };
  },
};
