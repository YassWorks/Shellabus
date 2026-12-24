import { z } from "zod";
import { shuffledIndices } from "@/core/grade/shuffle";
import { bool, problemText, strict, text } from "@/core/schema/scalars";
import {
  gradeParts,
  letter,
  listItem,
  repeats,
  sharedFields,
  type QuestionDefinition,
} from "../definition";

const option = strict({
  text: text(),
  correct: bool().default(false),
  why: text().optional().meta({ description: "Shown next to this option after checking." }),
});

const schema = strict({
  type: z.literal("choice"),
  ...sharedFields,
  options: z
    .array(option)
    .min(2, {
      error: problemText("A choice question needs at least two options.", "Add another option."),
    })
    .refine((options) => options.some(({ correct }) => correct), {
      error: problemText(
        "This choice question has no correct option.",
        "Add `correct: true` to at least one option.",
      ),
    }),
  multiple: bool().optional().meta({ description: "Always show checkboxes." }),
  shuffle: bool().default(true).meta({ description: "Set to false to keep the written order." }),
});

export type ChoiceQuestion = z.output<typeof schema>;
/** Indices of the selected options, in the written order. */
export type ChoiceAnswer = number[];

export const allowsSeveral = ({ options, multiple }: ChoiceQuestion) =>
  multiple === true || options.filter(({ correct }) => correct).length > 1;

export const optionOrder = ({ options, shuffle }: ChoiceQuestion, seed: number) =>
  shuffle ? shuffledIndices(options.length, seed) : options.map((_, i) => i);

/** How much longer than every wrong option the correct one may be before it gives itself away. */
const LENGTH_RATIO = 1.6;
const LENGTH_MARGIN = 25;

export const choice: QuestionDefinition<ChoiceQuestion, ChoiceAnswer> = {
  type: "choice",
  schema,
  markdown: ({ options }) =>
    options.flatMap(({ text, why }, i) => [
      { path: ["options", i, "text"], text },
      ...(why ? [{ path: ["options", i, "why"], text: why }] : []),
    ]),
  review: ({ options }) => {
    const correct = options.filter((entry) => entry.correct);
    const longestWrong = Math.max(
      0,
      ...options.filter((entry) => !entry.correct).map((entry) => entry.text.length),
    );
    const giveaway = options.findIndex(
      (entry) =>
        entry.correct &&
        entry.text.length > longestWrong * LENGTH_RATIO &&
        entry.text.length > longestWrong + LENGTH_MARGIN,
    );
    return [
      ...repeats(options.map(({ text }) => text)).map((i) => ({
        code: "duplicate-option",
        severity: "warning" as const,
        path: ["options", i],
        message: "Another option says exactly the same thing.",
        fix: "Change or remove one of them.",
      })),
      ...(correct.length === 1 && giveaway >= 0
        ? [
            {
              code: "obvious-option",
              severity: "warning" as const,
              path: ["options", giveaway],
              message: "The correct option is much longer than the others, which gives it away.",
              fix: "Shorten it, or make the wrong options as detailed.",
            },
          ]
        : []),
    ];
  },
  emptyAnswer: () => [],
  isAnswered: (_, answer) => answer.length > 0,
  grade: ({ options }, answer) =>
    gradeParts(options.map(({ correct }, i) => correct === answer.includes(i))),
  print: (question, seed) => {
    const { options } = question;
    const order = optionOrder(question, seed);
    return {
      question: [
        allowsSeveral(question) ? "Select all that apply." : "Pick one.",
        "",
        ...order.map((index, i) => listItem(`${letter(i)}.`, options[index]!.text)),
      ].join("\n"),
      answer: order
        .flatMap((index, i) => {
          const { correct, text, why } = options[index]!;
          const note = why ? ` (${why.trim()})` : "";
          if (correct) return [listItem(`- ${letter(i)} is correct:`, text.trim() + note)];
          return why ? [`- ${letter(i)} is wrong${note}`] : [];
        })
        .join("\n"),
    };
  },
};
