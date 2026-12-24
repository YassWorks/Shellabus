import { expect, test } from "vitest";
import { loadCourse } from "@/core/parse/course";
import { audit } from "../../tools/audit";
import { codes, courseFiles } from "./helpers";

const questions = (count: number) =>
  Array.from({ length: count }, () => "- type: text\n  prompt: p\n  answers: [a]\n").join("");

/** Two lessons, `one/first` and `one/second`, with two questions each. */
async function run(concepts: string, report = "") {
  const { course } = await loadCourse(
    courseFiles({
      "chapters/01-one/01-first/questions.yaml": questions(2),
      "chapters/01-one/02-second/lesson.md": "---\ntitle: Second\n---\n\nText.\n",
      "chapters/01-one/02-second/questions.yaml": questions(2),
    }),
  );
  return audit({ concepts, course: course!, report });
}

const concept = (id: string, extra: string, importance = "core") =>
  `- id: ${id}
  name: Name of ${id}
  plain: It is ${id}.
  importance: ${importance}
  origin: source
  sources: [a.pdf p. 1]
  ${extra}
`;

const TAUGHT = "taught_in: one/first\n  tested_in: [one/first#1, one/second#2]";

test("a complete map passes", async () => {
  const map =
    concept("ip", TAUGHT) +
    concept("mask", `needs: [ip]\n  ${TAUGHT}`) +
    concept("history", "cut: Not needed.", "peripheral") +
    concept("trivia", "taught_in: one/second", "peripheral");
  expect(await run(map)).toEqual([]);
});

test.each([
  ["not-taught", concept("ip", "tested_in: [one/first#1, one/first#2]")],
  ["core-cut", concept("ip", "cut: Too hard.")],
  ["cut-and-taught", concept("ip", `cut: No.\n  ${TAUGHT}`)],
  [
    "late-prerequisite",
    concept("ip", `needs: [mask]\n  ${TAUGHT}`) +
      concept("mask", "taught_in: one/second\n  tested_in: [one/second#1, one/second#2]"),
  ],
  [
    "cut-prerequisite",
    concept("ip", `needs: [mask]\n  ${TAUGHT}`) + concept("mask", "cut: No.", "peripheral"),
  ],
  ["unknown-prerequisite", concept("ip", `needs: [msk]\n  ${TAUGHT}`)],
  [
    "circular-prerequisite",
    concept("ip", `needs: [mask]\n  ${TAUGHT}`) + concept("mask", `needs: [ip]\n  ${TAUGHT}`),
  ],
  ["not-tested", concept("ip", "taught_in: one/first\n  tested_in: [one/first#1]")],
  ["not-tested", concept("ip", "taught_in: one/first\n  tested_in: [one/first#1, one/first#1]")],
  ["not-tested", concept("ip", "taught_in: one/first", "supporting")],
  ["unknown-lesson", concept("ip", "taught_in: one/frst\n  tested_in: [one/first#1, one/first#2]")],
  ["unknown-question", concept("ip", `${TAUGHT.replace("#2", "#3")}`, "supporting")],
  ["unknown-question", concept("ip", `${TAUGHT.replace("#2", "")}`, "supporting")],
  ["unknown-question", concept("ip", `${TAUGHT.replace("one/second", "two/x")}`, "supporting")],
  ["tested-early", concept("ip", TAUGHT.replace("taught_in: one/first", "taught_in: one/second"))],
  ["duplicate-concept", concept("ip", TAUGHT) + concept("ip", TAUGHT)],
  ["basics-reason", concept("ip", TAUGHT).replace("origin: source", "origin: basics")],
  ["no-sources", concept("ip", TAUGHT).replace("sources: [a.pdf p. 1]\n", "\n")],
  ["invalid-value", concept("ip", TAUGHT, "huge")],
  ["unknown-key", concept("ip", `${TAUGHT}\n  teached_in: x`)],
  ["yaml-syntax", "- id: a: b"],
])("%s", async (code, map) => {
  const problems = await run(map);
  expect(codes(problems)).toEqual([code]);
  expect(problems[0]!.line).toBeGreaterThan(0);
});

test("three questions of one type in a row are reported", async () => {
  const { course } = await loadCourse(
    courseFiles({ "chapters/01-one/01-first/questions.yaml": questions(3) }),
  );
  const concepts = concept("ip", "taught_in: one/first\n  tested_in: [one/first#1, one/first#2]");
  const problems = audit({ concepts, course: course!, report: "" });
  expect(codes(problems)).toEqual(["same-type-in-a-row"]);
  expect(problems[0]!.message).toContain("`one/first#3`");
});

test("a cut core concept is fine once the report mentions it", async () => {
  const map = concept("ip", "cut: Too hard.");
  expect(await run(map, "Left out: name of IP, because it needs a lab.")).toEqual([]);
});
