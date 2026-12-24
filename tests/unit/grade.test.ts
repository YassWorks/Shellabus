import { describe, expect, test } from "vitest";
import { matchesAny, normalizeAnswer } from "@/core/grade/compare";
import { disorderedIndices, shuffledIndices } from "@/core/grade/shuffle";
import { extractBlanks } from "@/core/markdown/blanks";
import { bankWords } from "@/questions/blanks/definition";
import { optionOrder, type ChoiceQuestion } from "@/questions/choice/definition";
import { rightItems } from "@/questions/match/definition";
import { definitionFor, type Question, type QuestionType } from "@/questions/registry";
import { loadQuestions } from "./helpers";

async function question<Type extends QuestionType>(type: Type, yaml: string) {
  const { questions, problems } = await loadQuestions(`- type: ${type}\n  explanation: x\n${yaml}`);
  expect(problems).toEqual([]);
  return questions[0] as Extract<Question, { type: Type }>;
}

const grade = (subject: Question, answer: unknown) =>
  definitionFor(subject.type).grade(subject, answer);
const isAnswered = (subject: Question, answer: unknown) =>
  definitionFor(subject.type).isAnswered(subject, answer);

describe("text comparison", () => {
  test("ignores spacing, case, quote style and Unicode composition", () => {
    expect(matchesAny("  domain   NAME system ", ["Domain Name System"])).toBe(true);
    expect(matchesAny("it\u2019s \u201Cok\u201D", ['it\'s "ok"'])).toBe(true);
    expect(matchesAny("cafe\u0301", ["caf\u00E9"])).toBe(true);
    expect(normalizeAnswer("a\u00A0b")).toBe("a b");
  });

  test("respects case when asked and never forgives typos", () => {
    expect(matchesAny("dns", ["DNS"], true)).toBe(false);
    expect(matchesAny("DNSS", ["DNS"])).toBe(false);
  });
});

describe("shuffling", () => {
  test("is stable for a seed and keeps every item", () => {
    const first = shuffledIndices(10, 42);
    expect(shuffledIndices(10, 42)).toEqual(first);
    expect(first.toSorted((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(shuffledIndices(10, 43)).not.toEqual(first);
  });

  test("an order question never starts solved", () => {
    for (let seed = 0; seed < 2000; seed++) {
      expect(disorderedIndices(3, seed)).not.toEqual([0, 1, 2]);
    }
  });
});

describe("choice", () => {
  const yaml = `  prompt: Which are private?
  options:
    - text: 10.0.0.5
      correct: true
    - text: 192.168.1.20
      correct: true
    - text: 8.8.8.8`;

  test("needs exactly the correct options and marks each one", async () => {
    const subject = await question("choice", yaml);
    expect(grade(subject, [1, 0])).toEqual({ correct: true, parts: [true, true, true] });
    expect(grade(subject, [0])).toEqual({ correct: false, parts: [true, false, true] });
    expect(grade(subject, [0, 1, 2])).toEqual({ correct: false, parts: [true, true, false] });
    expect(isAnswered(subject, [])).toBe(false);
  });

  test("keeps the written order when shuffling is off", async () => {
    const subject: ChoiceQuestion = await question("choice", `${yaml}\n  shuffle: false`);
    expect(optionOrder(subject, 7)).toEqual([0, 1, 2]);
  });
});

describe("blanks", () => {
  test("accepts alternatives and needs every blank", async () => {
    const subject = await question("blanks", "  text: Use {{80|eighty}} or {{443}}.");
    expect(grade(subject, ["Eighty", "443"]).correct).toBe(true);
    expect(grade(subject, ["80", "80"])).toEqual({ correct: false, parts: [true, false] });
    expect(isAnswered(subject, ["80", " "])).toBe(false);
    expect(definitionFor("blanks").emptyAnswer(subject)).toEqual(["", ""]);
  });

  test("a bank holds one word per blank, with copies for equal answers", async () => {
    const subject = await question("blanks", "  text: '{{a|x}} {{a}} {{b}}'\n  bank: [c]");
    expect(bankWords(subject, 1).toSorted()).toEqual(["a", "a", "b", "c"]);
    expect(grade(subject, ["a", "a", "b"]).correct).toBe(true);
  });

  test("an empty bank is allowed", async () => {
    const subject = await question("blanks", "  text: 'x {{a}}'\n  bank: []");
    expect(bankWords(subject, 1)).toEqual(["a"]);
  });
});

test("text accepts any listed answer", async () => {
  const subject = await question("text", "  prompt: DNS?\n  answers: [Domain Name System, dns]");
  expect(grade(subject, "domain name system").correct).toBe(true);
  expect(grade(subject, "domain").correct).toBe(false);
  expect(isAnswered(subject, "  ")).toBe(false);
});

describe("match", () => {
  test("treats equal right values as interchangeable", async () => {
    const subject = await question(
      "match",
      `  prompt: Layer?
  pairs:
    - { left: TCP, right: Transport }
    - { left: UDP, right: Transport }
    - { left: IP, right: Network }
  extras: [Physical]`,
    );
    expect(rightItems(subject)).toEqual(["Transport", "Transport", "Network", "Physical"]);
    expect(grade(subject, [1, 0, 2]).correct).toBe(true);
    expect(grade(subject, [0, 1, 3])).toEqual({ correct: false, parts: [true, true, false] });
    expect(isAnswered(subject, [0, null, 2])).toBe(false);
  });
});

test("order marks each position", async () => {
  const subject = await question("order", "  prompt: Order?\n  items: [a, b, c]");
  expect(isAnswered(subject, null)).toBe(false);
  expect(grade(subject, [0, 1, 2]).correct).toBe(true);
  expect(grade(subject, [1, 0, 2])).toEqual({ correct: false, parts: [false, false, true] });
});

test("categorize marks each item", async () => {
  const subject = await question(
    "categorize",
    `  prompt: Sort
  groups:
    - { name: Private, items: [10.1.2.3, 192.168.0.1] }
    - { name: Public, items: [8.8.8.8] }`,
  );
  expect(grade(subject, [0, 0, 1]).correct).toBe(true);
  expect(grade(subject, [0, 1, 1])).toEqual({ correct: false, parts: [true, false, true] });
  expect(isAnswered(subject, [0, null, 1])).toBe(false);
});

describe("number", () => {
  test("accepts any expression with the right value", async () => {
    const subject = await question("number", "  prompt: Hosts?\n  answer: 2^6");
    expect(grade(subject, "64").correct).toBe(true);
    expect(grade(subject, "2(30+2)").correct).toBe(true);
    expect(grade(subject, "63").correct).toBe(false);
  });

  test("an unfinished calculation is an obstacle, not a wrong answer", async () => {
    const subject = await question("number", "  prompt: Hosts?\n  answer: 64");
    const { obstacle } = definitionFor("number");
    expect(obstacle!(subject, "2^")).toContain("not finished");
    expect(obstacle!(subject, "1/0")).toContain("zero");
    expect(obstacle!(subject, "2^6")).toBeUndefined();
  });

  test("applies the tolerance", async () => {
    const subject = await question("number", "  prompt: Pi?\n  answer: pi\n  tolerance: 0.01");
    expect(grade(subject, "3.14").correct).toBe(true);
    expect(grade(subject, "3.1").correct).toBe(false);
  });
});

describe("blank extraction", () => {
  test("handles alternatives, escapes and braces", () => {
    expect(extractBlanks("{{80|eighty}}").blanks).toEqual([["80", "eighty"]]);
    expect(extractBlanks("{{a\\|b}}").blanks).toEqual([["a|b"]]);
    expect(extractBlanks("{{{x}}}").blanks).toEqual([["{x}"]]);
    expect(extractBlanks("\\{{ .Values }}")).toMatchObject({
      markdown: "{{ .Values }}",
      blanks: [],
      problems: [],
    });
  });

  test("never reuses a private-use character from the text", () => {
    const { firstToken, markdown } = extractBlanks("\uE000 {{a}}");
    expect(firstToken).toBe(0xe001);
    expect(markdown).toBe("\uE000 \uE001");
  });

  test("reports empty and unclosed blanks", () => {
    expect(extractBlanks("{{}}").problems).toHaveLength(1);
    expect(extractBlanks("{{a|}}").problems).toHaveLength(1);
    expect(extractBlanks("{{a").problems).toHaveLength(1);
  });
});
