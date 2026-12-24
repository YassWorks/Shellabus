import { z } from "zod";
import { evaluate } from "@/core/calc/evaluate";
import { BASIC_KEYS, CALCULATOR_KEYS, type CalculatorKey } from "@/core/calc/keys";
import { absoluteTolerance, formatNumber, isWithin } from "@/core/calc/number";
import { problemText, strict, text } from "@/core/schema/scalars";
import { closest } from "@/core/suggest";
import { gradeParts, sharedFields, type Finding, type QuestionDefinition } from "../definition";

const key = z.enum(CALCULATOR_KEYS, {
  error: (issue) => {
    const match = closest(String(issue.input), CALCULATOR_KEYS);
    return problemText(
      `The calculator has no \`${String(issue.input)}\` key.`,
      match ? `Did you mean \`${match}\`?` : `Known keys: ${CALCULATOR_KEYS.join(" ")}.`,
    );
  },
});

const schema = strict({
  type: z.literal("number"),
  ...sharedFields,
  answer: text().meta({ description: "A number or an expression such as `2^6`." }),
  tolerance: z
    .string()
    .regex(/^\d+(\.\d+)?\s*%?$/, {
      error: problemText("This tolerance is not valid.", "Write `0.01` or `1%`."),
    })
    .default("0")
    .meta({
      type: ["number", "string"],
      description: "How far off an answer may be: absolute (`0.01`) or relative (`1%`).",
    }),
  unit: text().optional(),
  keys: z
    .union([z.enum(["basic", "scientific"]), z.array(key)], {
      error: (issue) =>
        Array.isArray(issue.input)
          ? undefined
          : problemText(
              "Unknown set of calculator keys.",
              'Write `basic`, `scientific`, or a list such as `[".", "+", "sqrt"]`.',
            ),
    })
    .default("basic"),
  angle: z
    .enum(["rad", "deg"], {
      error: problemText("Unknown angle unit.", "Write `rad` or `deg`."),
    })
    .default("rad"),
}).superRefine(({ answer, angle }, context) => {
  const { error } = evaluate(answer, angle);
  if (error) {
    context.addIssue({
      code: "custom",
      path: ["answer"],
      message: problemText(
        `The answer \`${answer}\` cannot be calculated. ${error}`,
        "Write a number or an expression such as `2^6`.",
      ),
    });
  }
});

export type NumberQuestion = z.output<typeof schema>;
/** The expression in the calculator's display. */
export type NumberAnswer = string;

export function enabledKeys({ keys }: NumberQuestion): readonly CalculatorKey[] {
  if (keys === "basic") return BASIC_KEYS;
  return keys === "scientific" ? CALCULATOR_KEYS : keys;
}

export const expectedValue = ({ answer, angle }: NumberQuestion) => evaluate(answer, angle).value!;

function review(question: NumberQuestion): Finding[] {
  const value = expectedValue(question);
  const keys = enabledKeys(question);
  const findings: Finding[] = [];
  if (value < 0 && !keys.includes("-")) {
    findings.push({
      code: "unreachable-answer",
      severity: "error",
      path: ["keys"],
      message: "The answer is negative, but the calculator has no `-` key.",
      fix: 'Add `"-"` to `keys`.',
    });
  }
  const isExact = Number(value.toFixed(6)) === value;
  if (!isExact && absoluteTolerance(question.tolerance, value) === 0) {
    findings.push({
      code: "missing-tolerance",
      severity: "warning",
      path: ["answer"],
      message: `The answer is ${formatNumber(value)}, and a rounded answer will be marked wrong.`,
      fix: "Say in the prompt how to round, and set a matching `tolerance`.",
    });
  }
  return findings;
}

export const number: QuestionDefinition<NumberQuestion, NumberAnswer> = {
  type: "number",
  schema,
  markdown: () => [],
  review,
  emptyAnswer: () => "",
  isAnswered: (_, answer) => answer.trim() !== "",
  obstacle: ({ angle }, answer) => evaluate(answer, angle).error,
  grade: (question, answer) => {
    const given = evaluate(answer, question.angle).value;
    const expected = expectedValue(question);
    const tolerance = absoluteTolerance(question.tolerance, expected);
    return gradeParts([given !== undefined && isWithin(given, expected, tolerance)]);
  },
  print: (question) => {
    const value = formatNumber(expectedValue(question));
    const unit = question.unit ? ` ${question.unit}` : "";
    const working = question.answer.trim() === value ? "" : ` (${question.answer.trim()})`;
    const tolerance = question.tolerance === "0" ? "" : `, within ${question.tolerance}`;
    return {
      question: `Give a number${question.unit ? ` in ${question.unit}` : ""}. A calculator is available.`,
      answer: `- ${value}${unit}${working}${tolerance}`,
    };
  },
};
