import { describe, expect, test } from "vitest";
import { orderFolders } from "@/core/ids/ids";
import { loadCourse } from "@/core/parse/course";
import { formatProblem, problemsAsText } from "@/core/problem";
import { codes, courseFiles, filesOf, LESSON, loadQuestions, QUESTIONS } from "./helpers";

const load = async (changes: Record<string, string | null>) => loadCourse(courseFiles(changes));

describe("course files", () => {
  test("a valid course loads with defaults", async () => {
    const { course, problems } = await load({});
    expect(problems).toEqual([]);
    expect(course).toMatchObject({
      id: "demo",
      language: "en",
      direction: "ltr",
      chapters: [{ id: "one", title: "One", lessons: [{ id: "one/first", title: "First" }] }],
    });
  });

  test("optional course fields are kept as written", async () => {
    const { course } = await load({
      "course.yaml":
        "format: 1\nid: demo\ntitle: Demo\ndescription: D\nversion: 1.10\nauthor: Jane\nlanguage: ar\ndirection: rtl\n",
    });
    expect(course).toMatchObject({ version: "1.10", language: "ar", direction: "rtl" });
  });

  test.each([
    ["format: 2\nid: a\ntitle: A\ndescription: D", "format version", 1],
    ["format: 1\nid: Bad Id\ntitle: A\ndescription: D", "lowercase", 2],
    ["format: 1\nid: a\ndescription: D", "`title` is missing", 1],
    ["format: 1\nid: a\ntitle:\ndescription: D", "empty", 3],
    ["format: 1\nid: a\ntitle: A\ndescription: D\ndirection: up", "direction", 5],
    ["format: 1\nid: a\ntitle: A\ndescription: D\nlanguage: English!", "language code", 5],
    ["format: 1\nid: a\ntitle: [A]\ndescription: D", "should be text", 3],
  ])("reports %j", async (yaml, message, line) => {
    const { course, problems } = await load({ "course.yaml": yaml });
    expect(course).toBeUndefined();
    expect(problems).toHaveLength(1);
    expect(problems[0]!.message).toContain(message);
    expect(problems[0]).toMatchObject({ file: "course.yaml", line });
  });

  test("an unknown key gets a suggestion on its own line", async () => {
    const { problems } = await load({
      "course.yaml": "format: 1\nid: a\ntitle: A\ndescription: D\nlanguge: en\nzzz: 1\n",
    });
    expect(problems.map(formatProblem)).toEqual([
      "`course.yaml`, line 5: Unknown key `languge`. Did you mean `language`?",
      expect.stringMatching(/line 6: Unknown key `zzz`\. Remove it\. Known keys: format, id/),
    ]);
  });

  test("all problems in all files are reported at once", async () => {
    const { problems } = await load({
      "course.yaml": "format: 1\nid: a\ntitle: A\n",
      "chapters/01-one/chapter.yaml": "titel: One\n",
      [LESSON]: "no front matter",
      [QUESTIONS]: "- type: choise\n",
    });
    expect(codes(problems).toSorted()).toEqual(
      ["front-matter", "missing-key", "missing-key", "question-type", "unknown-key"].toSorted(),
    );
    expect(problemsAsText(problems)).toContain("Did you mean `choice`?");
  });

  test("missing pieces are named", async () => {
    expect(codes((await load({ "course.yaml": null })).problems)).toEqual(["missing-file"]);
    expect(codes((await load({ [LESSON]: null, [QUESTIONS]: "[]" })).problems)).toEqual([
      "missing-file",
    ]);
    expect(codes((await loadCourse(filesOf({}))).problems)).toContain("missing-file");
    const empty = await load({ "chapters/01-one/chapter.yaml": null, [LESSON]: null });
    expect(codes(empty.problems)).toEqual(["no-chapters"]);
  });

  test("misnamed and stray files are pointed out", async () => {
    const { course, problems } = await load({
      "chapters/01-one/01-first/question.yaml": "[]",
      "assets/old.png": "x",
    });
    expect(course).toBeDefined();
    expect(codes(problems)).toEqual(["unused-asset", "unexpected-file"]);
    expect(problems[1]!.fix).toContain("questions.yaml");
  });

  test("files that are not UTF-8 are reported", async () => {
    const files = courseFiles();
    files.set("course.yaml", new Uint8Array([0xff, 0xfe, 0x41]));
    expect(codes((await loadCourse(files)).problems)).toContain("encoding");
  });

  test("Windows line endings work", async () => {
    const { problems } = await load({ [LESSON]: "---\r\ntitle: First\r\n---\r\n\r\nText.\r\n" });
    expect(problems).toEqual([]);
  });
});

describe("folder order and IDs", () => {
  const ids = (names: string[]) => orderFolders(names, "chapters").folders.map(({ id }) => id);
  const problems = (names: string[]) => codes(orderFolders(names, "chapters").problems);

  test("sorts by number, not by text", () => {
    expect(ids(["10-ten", "2-two", "001-one"])).toEqual(["one", "two", "ten"]);
  });

  test("reordering keeps the IDs", () => {
    expect(ids(["01-b", "02-a"]).toSorted()).toEqual(ids(["01-a", "02-b"]).toSorted());
  });

  test("rejects names that have no clear place", () => {
    expect(problems(["basics"])).toEqual(["folder-number"]);
    expect(problems(["01-a", "1-b"])).toEqual(["duplicate-number"]);
    expect(problems(["01-a", "02-a"])).toEqual(["duplicate-id"]);
    expect(orderFolders(["01-My Lesson"], "c").problems[0]!.fix).toContain("`01-my-lesson`");
  });
});

describe("YAML keeps exactly what the author typed", () => {
  test("numbers, booleans and null stay text", async () => {
    const { questions, problems } = await loadQuestions(
      "- type: text\n  prompt: p\n  explanation: e\n  answers: [1.10, 010, yes, null, 1e3, ~, 0x1F]\n",
    );
    expect(problems).toEqual([]);
    expect(questions[0]).toMatchObject({
      answers: ["1.10", "010", "yes", "null", "1e3", "~", "0x1F"],
    });
  });

  test.each([
    ["- type: text\n  prompt: What is: this\n  answers: [a]", "cannot read this value", 2],
    ["- type: blanks\n  text: {{80}} is it", "cannot read this value", 2],
    ['- type: blanks\n  text: "\\{{"', "backslash", 2],
    ["- type: text\n\tprompt: p", "tab", 2],
    ["- type: text\n  type: text", "twice", 2],
    ["- type: text\n  answers: [*nope]", "anchors", undefined],
    ["", "empty", undefined],
    ["questions:\n  - type: text", "must be a list", 1],
  ])("explains %j", async (yaml, message, line) => {
    const { problems } = await loadQuestions(yaml);
    expect(problems[0]!.message).toContain(message);
    expect(problems[0]!.line).toBe(line);
  });

  test("anchors cannot be used to blow up memory", async () => {
    const bomb = ["a: &a [x,x,x,x,x,x,x,x,x]"];
    for (let i = 1; i < 12; i++) {
      const previous = String.fromCharCode(96 + i);
      const name = String.fromCharCode(97 + i);
      bomb.push(`${name}: &${name} [${Array(9).fill(`*${previous}`).join(",")}]`);
    }
    const { problems } = await load({ "course.yaml": bomb.join("\n") });
    expect(codes(problems)).toContain("yaml-alias");
  });
});
