import { z } from "zod";
import { shuffledIndices } from "@/core/grade/shuffle";
import { problemText, strict, text } from "@/core/schema/scalars";
import {
  gradeParts,
  listItem,
  repeats,
  sharedFields,
  type QuestionDefinition,
} from "../definition";

const group = strict({
  name: text(),
  items: z.array(text()).min(1, {
    error: problemText("This group has no items.", "Add at least one item, or remove the group."),
  }),
});

const schema = strict({
  type: z.literal("categorize"),
  ...sharedFields,
  groups: z
    .array(group)
    .min(2, { error: problemText("There must be at least two groups.", "Add another group.") })
    .max(5, { error: problemText("There can be at most five groups.", "Merge some groups.") }),
});

export type CategorizeQuestion = z.output<typeof schema>;
/** For each item of `groupedItems`, the index of the chosen group, or null. */
export type CategorizeAnswer = (number | null)[];

/** Every item with the index of the group it belongs to. */
export const groupedItems = ({ groups }: CategorizeQuestion) =>
  groups.flatMap(({ items }, group) => items.map((item) => ({ item, group })));

export const itemOrder = (question: CategorizeQuestion, seed: number) =>
  shuffledIndices(groupedItems(question).length, seed);

export const categorize: QuestionDefinition<CategorizeQuestion, CategorizeAnswer> = {
  type: "categorize",
  schema,
  markdown: ({ groups }) =>
    groups.flatMap(({ name, items }, g) => [
      { path: ["groups", g, "name"], text: name },
      ...items.map((item, i) => ({ path: ["groups", g, "items", i], text: item })),
    ]),
  review: (question) => {
    const paths = question.groups.flatMap(({ items }, g) =>
      items.map((_, i) => ["groups", g, "items", i]),
    );
    return [
      ...repeats(groupedItems(question).map(({ item }) => item)).map((i) => ({
        code: "duplicate-item",
        severity: "error" as const,
        path: paths[i]!,
        message: "This item appears twice.",
        fix: "Keep it in one group only.",
      })),
      ...repeats(question.groups.map(({ name }) => name)).map((i) => ({
        code: "duplicate-group",
        severity: "error" as const,
        path: ["groups", i, "name"],
        message: "Two groups have the same name.",
        fix: "Rename one of them.",
      })),
    ];
  },
  emptyAnswer: (question) => groupedItems(question).map(() => null),
  isAnswered: (_, answer) => answer.every((group) => group !== null),
  grade: (question, answer) =>
    gradeParts(groupedItems(question).map(({ group }, i) => answer[i] === group)),
  print: (question, seed) => {
    const items = groupedItems(question);
    const order = itemOrder(question, seed);
    return {
      question: [
        `Sort each item into one of these groups: ${question.groups.map(({ name }) => name).join(" / ")}`,
        "",
        ...order.map((index, i) => listItem(`${i + 1}.`, items[index]!.item)),
      ].join("\n"),
      answer: question.groups
        .map(({ name }, g) => {
          const numbers = order.flatMap((index, i) => (items[index]!.group === g ? [i + 1] : []));
          return `- ${name}: ${numbers.join(", ")}`;
        })
        .join("\n"),
    };
  },
};
