import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import { loadCourse } from "@/core/parse/course";
import { readZip } from "@/core/parse/files";

/** The committed bundle runs alone in an empty folder, as it does for someone with only the skill. */
let folder: string;
beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "course-tool-"));
  const bundle = ".claude/skills/course-author/scripts/course.mjs";
  copyFileSync(bundle, join(folder, "course.mjs"));
});
afterAll(() => rmSync(folder, { recursive: true, force: true }));

function run(...args: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, ["course.mjs", ...args], {
    cwd: folder,
    encoding: "utf8",
  });
  return { status, output: stdout + stderr };
}

test("wrong usage exits with 2", () => {
  expect(run().status).toBe(2);
  expect(run("fly").output).toContain('no command "fly"');
  expect(run("validate").status).toBe(2);
  expect(run("validate", "nowhere").status).toBe(2);
  expect(run("validate", "a", "b").status).toBe(2);
  expect(run("validate", "a", "--loud").status).toBe(2);
  expect(run("--help").status).toBe(0);
});

test("a new course validates, packs and loads", async () => {
  expect(run("new", "work/course").status).toBe(0);
  expect(run("new", "work/course").status).toBe(2);
  expect(run("validate", "work/course", "--strict").status).toBe(0);
  expect(run("pack", "work/course").status).toBe(0);

  const zip = join(folder, "work/dist/course.zip");
  const { files } = readZip(new Uint8Array(readFileSync(zip)));
  const { course, problems } = await loadCourse(files);
  expect(problems).toEqual([]);
  expect(course!.id).toBe("course");
  expect(run("validate", "work/dist/course.zip", "--strict").status).toBe(0);

  const before = readFileSync(zip);
  run("pack", "work/course");
  expect(readFileSync(zip).equals(before)).toBe(true);
});

test("the reader file holds no answers and the key does", () => {
  run("new", "read/course");
  expect(run("reader", "read/course").status).toBe(0);
  expect(run("answers", "read/course").status).toBe(0);
  const reader = readFileSync(join(folder, "read/reader.md"), "utf8");
  const answers = readFileSync(join(folder, "read/answers.md"), "utf8");
  expect(reader).toContain("Folders are sorted by the [blank 1] at the start");
  expect(reader).not.toMatch(/leaves room to explain|correct|remembers none/);
  expect(answers).toContain("- Blank 1: number");
  expect(answers).toMatch(/- [AB] is correct: One/);
  expect(answers).toContain("Explanation: One idea per lesson");
});

const sample = join(process.cwd(), "courses/how-the-internet-finds-things");

test("single lessons can be printed for another reader", () => {
  const lessons = "finding-a-machine/names,near-and-far/next-door";
  expect(run("reader", sample, "--only", lessons, "--out", "two.md").status).toBe(0);
  const headings = readFileSync(join(folder, "two.md"), "utf8").match(/^## Lesson .*$/gm)!;
  expect(headings).toHaveLength(2);
  expect(headings[0]).toMatch(/^## Lesson 1\.2: .*`finding-a-machine\/names`/);
  expect(headings[1]).toMatch(/^## Lesson 2\.3: .*`near-and-far\/next-door`/);
  const unknown = run("reader", sample, "--only", "near-and-far/nothing");
  expect(unknown.status).toBe(2);
  expect(unknown.output).toContain('no lesson "near-and-far/nothing"');
});

test("the answers in the reader file follow no pattern", () => {
  expect(run("answers", sample, "--out", "sample.md").status).toBe(0);
  const key = readFileSync(join(folder, "sample.md"), "utf8");
  const most = (values: string[]) =>
    Math.max(...[...new Set(values)].map((value) => values.filter((v) => v === value).length));

  const letters = [...key.matchAll(/^- ([A-F]) is correct/gm)].map(([, letter]) => letter!);
  expect(letters.length).toBeGreaterThan(20);
  expect(most(letters) / letters.length).toBeLessThan(0.5);
  const orders = [...key.matchAll(/^- ([A-F](?:, [A-F]){3,})$/gm)].map(([, order]) => order!);
  expect(orders.length).toBeGreaterThan(4);
  expect(most(orders)).toBe(1);
});

test("problems exit with 1, and warnings only when strict", () => {
  run("new", "bad/course");
  const questions = join(folder, "bad/course/chapters/01-basics/01-first-lesson/questions.yaml");
  writeFileSync(questions, "- type: text\n  prompt: p\n  answers: [a]\n");
  expect(run("validate", "bad/course").status).toBe(0);
  const strict = run("validate", "bad/course", "--strict");
  expect(strict.status).toBe(1);
  expect(strict.output).toContain("warning, line 1: This question has no explanation.");
  expect(run("pack", "bad/course").status).toBe(1);
  expect(existsSync(join(folder, "bad/dist"))).toBe(false);

  writeFileSync(questions, "- type: text\n  prompt: p\n");
  const json = run("validate", "bad/course", "--json");
  expect(json.status).toBe(1);
  expect(JSON.parse(json.output)).toMatchObject({
    ok: false,
    problems: [{ code: "missing-key", severity: "error", line: 1 }],
  });
});

test("audit reads the working folder", () => {
  run("new", "job/course");
  expect(run("audit", "job").status).toBe(2);
  const map = `- id: one-idea
  name: One idea
  plain: A lesson teaches one thing.
  importance: core
  origin: source
  sources: [notes.md]
  taught_in: basics/first-lesson
  tested_in: [basics/first-lesson#1]
`;
  writeFileSync(join(folder, "job/concepts.yaml"), map);
  const failing = run("audit", "job");
  expect(failing.status).toBe(1);
  expect(failing.output).toContain("tested only once");
  writeFileSync(
    join(folder, "job/concepts.yaml"),
    map.replace("lesson#1]", "lesson#1, basics/first-lesson#2]"),
  );
  expect(run("audit", "job").status).toBe(0);
});
