import { z } from "zod";
import { normalizeAnswer } from "@/core/grade/compare";
import { shuffledIndices } from "@/core/grade/shuffle";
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
  type: z.literal("match"),
  ...sharedFields,
  pairs: z.array(strict({ left: text(), right: text() })).min(2, {
    error: problemText("A match question needs at least two pairs.", "Add another pair."),
  }),
  extras: z.array(text()).default([]).meta({ description: "Wrong options for the right column." }),
});

export type MatchQuestion = z.output<typeof schema>;
/** For each left item, the index of the linked right item in `rightItems`, or null. */
export type MatchAnswer = (number | null)[];

export const rightItems = ({ pairs, extras }: MatchQuestion) => [
  ...pairs.map(({ right }) => right),
  ...extras,
];

/** Two pairs may share a right side, and then either copy is a right answer. */
const isSame = (a: string, b: string) => normalizeAnswer(a, true) === normalizeAnswer(b, true);

export const rightOrder = (question: MatchQuestion, seed: number) =>
  shuffledIndices(rightItems(question).length, seed);

export const match: QuestionDefinition<MatchQuestion, MatchAnswer> = {
  type: "match",
  schema,
  markdown: ({ pairs, extras }) => [
    ...pairs.flatMap(({ left, right }, i) => [
      { path: ["pairs", i, "left"], text: left },
      { path: ["pairs", i, "right"], text: right },
    ]),
    ...extras.map((extra, i) => ({ path: ["extras", i], text: extra })),
  ],
  review: ({ pairs, extras }) => [
    ...repeats(pairs.map(({ left }) => left)).map((i) => ({
      code: "duplicate-left",
      severity: "error" as const,
      path: ["pairs", i, "left"],
      message: "Two pairs have the same left side, so they cannot be told apart.",
      fix: "Change one of them.",
    })),
    ...extras.flatMap((extra, i) =>
      pairs.some(({ right }) => isSame(right, extra))
        ? [
            {
              code: "extra-answer",
              severity: "error" as const,
              path: ["extras", i],
              message: "This extra is also a correct right side.",
              fix: "Extras must be wrong for every pair. Change or remove it.",
            },
          ]
        : [],
    ),
  ],
  emptyAnswer: ({ pairs }) => pairs.map(() => null),
  isAnswered: (_, answer) => answer.every((right) => right !== null),
  grade: (question, answer) => {
    const rights = rightItems(question);
    return gradeParts(
      question.pairs.map(({ right }, i) => {
        const chosen = answer[i];
        return chosen != null && isSame(rights[chosen]!, right);
      }),
    );
  },
  print: (question, seed) => {
    const rights = rightItems(question);
    const order = rightOrder(question, seed);
    return {
      question: [
        "Match each number with one letter.",
        "",
        ...question.pairs.map(({ left }, i) => listItem(`${i + 1}.`, left)),
        "",
        ...order.map((index, i) => listItem(`${letter(i)}.`, rights[index]!)),
      ].join("\n"),
      answer: question.pairs
        .map(({ right }, i) => {
          const letters = order.flatMap((index, position) =>
            isSame(rights[index]!, right) ? [letter(position)] : [],
          );
          return listItem(`- ${i + 1} goes with ${letters.join(" or ")}:`, right);
        })
        .join("\n"),
    };
  },
};
