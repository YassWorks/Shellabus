import { describe, expect, test } from "vitest";
import { codes, loadQuestions } from "./helpers";

const VALID: Record<string, string> = {
  choice: "prompt: p\n  options: [{ text: a, correct: true }, { text: b, why: no }]",
  blanks: "text: |\n    HTTP uses {{80|eighty}} and \\{{x}}.\n  bank: ['22']",
  text: "prompt: p\n  answers: [a]\n  caseSensitive: true",
  match: "prompt: p\n  pairs: [{ left: a, right: b }, { left: c, right: d }]\n  extras: [e]",
  order: "prompt: p\n  items: [a, b, c]",
  categorize: "prompt: p\n  groups: [{ name: g, items: [a] }, { name: h, items: [b] }]",
  number: "prompt: p\n  answer: 2^6\n  tolerance: 1%\n  unit: addresses\n  keys: ['.', '+', sqrt]",
};

describe.each(Object.entries(VALID))("%s", (type, body) => {
  test("is valid", async () => {
    const { questions, problems } = await loadQuestions(
      `- type: ${type}\n  ${body}\n  hint: h\n  explanation: e\n`,
    );
    expect(problems).toEqual([]);
    expect(questions[0]!.type).toBe(type);
  });

  test("warns when the explanation is missing", async () => {
    const { problems } = await loadQuestions(`- type: ${type}\n  ${body}\n`);
    expect(codes(problems)).toEqual(["missing-explanation"]);
  });

  test("rejects unknown keys", async () => {
    const { problems } = await loadQuestions(`- type: ${type}\n  ${body}\n  explanaton: e\n`);
    expect(codes(problems)).toEqual(["unknown-key"]);
    expect(problems[0]!.fix).toBe("Did you mean `explanation`?");
  });

  test.skipIf(type === "blanks")("needs a prompt", async () => {
    const withoutPrompt = body.replace("prompt: p\n  ", "");
    const { problems } = await loadQuestions(`- type: ${type}\n  ${withoutPrompt}\n`);
    expect(problems[0]!.message).toContain("`prompt` is missing");
  });
});

test.each([
  ["choice", "prompt: p\n  options: [{ text: a, correct: true }]", "at least two options"],
  ["choice", "prompt: p\n  options: [{ text: a }, { text: b }]", "no correct option"],
  ["choice", "prompt: p\n  options: [a, b]", "should be a group of keys"],
  ["choice", "prompt: p\n  options: [{ text: a, correct: maybe }, { text: b }]", "true or false"],
  ["blanks", "text: nothing here", "no blanks"],
  ["blanks", "text: 'a {{b'", "never closed"],
  ["blanks", "text: 'a {{}}'", "empty answer"],
  ["blanks", "text: '[x](https://a.b/{{c}})'", "no input can go"],
  ["blanks", "text: '[{{c}}](https://a.b)'", "no input can go"],
  ["blanks", "text: '$$x = {{c}}$$'", "no input can go"],
  ["blanks", "text: 'a {{80}}'\n  bank: ['80']", "also a correct answer"],
  ["text", "prompt: p\n  answers: []", "accepts no answers"],
  ["match", "prompt: p\n  pairs: [{ left: a, right: b }]", "at least two pairs"],
  ["match", "prompt: p\n  pairs: [{ left: a, right: b }, { left: a, right: c }]", "same left side"],
  [
    "match",
    "prompt: p\n  pairs: [{ left: a, right: b }, { left: c, right: d }]\n  extras: [b]",
    "also a correct right side",
  ],
  ["order", "prompt: p\n  items: [a, b]", "at least three"],
  ["order", "prompt: p\n  items: [a, b, a]", "same"],
  ["categorize", "prompt: p\n  groups: [{ name: g, items: [a] }]", "at least two groups"],
  [
    "categorize",
    "prompt: p\n  groups: [{ name: g, items: [a] }, { name: h, items: [a] }]",
    "appears twice",
  ],
  [
    "categorize",
    `prompt: p\n  groups: [${[1, 2, 3, 4, 5, 6].map((n) => `{ name: g${n}, items: [i${n}] }`)}]`,
    "at most five",
  ],
  ["number", "prompt: p\n  answer: 2^", "cannot be calculated"],
  ["number", "prompt: p\n  answer: 1\n  tolerance: some", "tolerance is not valid"],
  ["number", "prompt: p\n  answer: 1\n  keys: advanced", "Unknown set"],
  ["number", "prompt: p\n  answer: 1\n  keys: [sqr]", "no `sqr` key"],
  ["number", "prompt: p\n  answer: -1\n  keys: ['.']", "negative"],
])("%s rejects %j", async (type, body, message) => {
  const { questions, problems } = await loadQuestions(
    `- type: ${type}\n  ${body}\n  explanation: e\n`,
  );
  expect(questions).toEqual([]);
  expect(problems.map((problem) => problem.message).join("\n")).toContain(message);
  expect(problems[0]!.line).toBeGreaterThan(0);
});

test.each([
  ["match", "pairs: [{ left: -p, right: port }, { left: -P, right: password }]\n  extras: [Port]"],
  ["categorize", "groups: [{ name: Python, items: ['True'] }, { name: YAML, items: ['true'] }]"],
])("%s tells -p and -P apart", async (type, body) => {
  const { problems } = await loadQuestions(
    `- type: ${type}\n  prompt: p\n  ${body}\n  explanation: e\n`,
  );
  expect(problems).toEqual([]);
});

test("the error points at the line of the broken question", async () => {
  const { problems } = await loadQuestions(
    [
      "- type: text",
      "  prompt: fine",
      "  answers: [a]",
      "  explanation: e",
      "- type: choice",
      "  prompt: broken",
      "  explanation: e",
      "  options:",
      "    - text: a",
      "    - text: b",
    ].join("\n"),
  );
  expect(problems).toHaveLength(1);
  expect(problems[0]).toMatchObject({
    line: 9,
    message: "This choice question has no correct option.",
    fix: "Add `correct: true` to at least one option.",
  });
});

test.each([
  [
    "obvious-option",
    "- type: choice\n  prompt: p\n  explanation: e\n  options:\n    - text: Because the name has to become an address before any connection can be made\n      correct: true\n    - text: It is faster\n    - text: It is safer",
  ],
  [
    "duplicate-option",
    "- type: choice\n  prompt: p\n  explanation: e\n  options: [{ text: a, correct: true }, { text: b }, { text: b }]",
  ],
  ["missing-tolerance", "- type: number\n  prompt: p\n  explanation: e\n  answer: 10/3"],
])("warns about %s", async (code, yaml) => {
  const { questions, problems } = await loadQuestions(yaml);
  expect(questions).toHaveLength(1);
  expect(codes(problems)).toEqual([code]);
});
