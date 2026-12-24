import { z } from "zod";
import { disorderedIndices } from "@/core/grade/shuffle";
import { problemText, strict, text } from "@/core/schema/scalars";
import {
  gradeParts,
  letter,
  listItem,
  repeats,
  sharedFields,
  type QuestionDefinition,
} from "../definition";

const schema = strict({
  type: z.literal("order"),
  ...sharedFields,
  items: z
    .array(text())
    .min(3, {
      error: problemText("An order question needs at least three items.", "Add another item."),
    })
    .meta({ description: "The items in the correct order. The learner sees them shuffled." }),
});

export type OrderQuestion = z.output<typeof schema>;
/** Item indices in the learner's order, or null while the learner has moved nothing. */
export type OrderAnswer = number[] | null;

export const startingOrder = ({ items }: OrderQuestion, seed: number) =>
  disorderedIndices(items.length, seed);

export const order: QuestionDefinition<OrderQuestion, OrderAnswer> = {
  type: "order",
  schema,
  markdown: ({ items }) => items.map((item, i) => ({ path: ["items", i], text: item })),
  review: ({ items }) =>
    repeats(items).map((i) => ({
      code: "duplicate-item",
      severity: "error" as const,
      path: ["items", i],
      message: "Two items are the same, so their order cannot be judged.",
      fix: "Make each item different.",
    })),
  emptyAnswer: () => null,
  isAnswered: (_, answer) => answer !== null,
  grade: ({ items }, answer) => gradeParts(items.map((_, i) => answer?.[i] === i)),
  print: (question, seed) => {
    const shuffled = startingOrder(question, seed);
    return {
      question: [
        "Put these in the right order.",
        "",
        ...shuffled.map((index, i) => listItem(`${letter(i)}.`, question.items[index]!)),
      ].join("\n"),
      answer: `- ${question.items.map((_, i) => letter(shuffled.indexOf(i))).join(", ")}`,
    };
  },
};
