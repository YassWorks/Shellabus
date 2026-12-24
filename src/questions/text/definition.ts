import { z } from "zod";
import { matchesAny } from "@/core/grade/compare";
import { bool, problemText, strict, text as textField } from "@/core/schema/scalars";
import { gradeParts, sharedFields, type QuestionDefinition } from "../definition";

const schema = strict({
  type: z.literal("text"),
  ...sharedFields,
  answers: z
    .array(textField())
    .min(1, {
      error: problemText("This question accepts no answers.", "Add at least one to `answers`."),
    })
    .meta({ description: "Every accepted answer. The first one is shown to the learner." }),
  caseSensitive: bool().default(false),
});

export type TextQuestion = z.output<typeof schema>;
export type TextAnswer = string;

export const text: QuestionDefinition<TextQuestion, TextAnswer> = {
  type: "text",
  schema,
  markdown: () => [],
  review: () => [],
  emptyAnswer: () => "",
  isAnswered: (_, answer) => answer.trim() !== "",
  grade: ({ answers, caseSensitive }, answer) =>
    gradeParts([matchesAny(answer, answers, caseSensitive)]),
  print: ({ answers }) => ({
    question: "Type a short answer.",
    answer: `- ${answers.join(" or ")}`,
  }),
};
