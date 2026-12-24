import { existsSync, readdirSync, readFileSync } from "node:fs";
import type { Code } from "mdast";
import { visit } from "unist-util-visit";
import { describe, expect, test } from "vitest";
import { parseMarkdown } from "@/core/markdown/remark";
import { YamlFile } from "@/core/parse/yaml";
import { questionTypes } from "@/questions/registry";
import { conceptsSchema } from "../../tools/audit";
import { loadLesson, loadQuestions } from "./helpers";

const codeIn = (path: string): Code[] => {
  const blocks: Code[] = [];
  visit(parseMarkdown(readFileSync(path, "utf8")), "code", (node) => {
    blocks.push(node);
  });
  return blocks;
};
const examples = codeIn("docs/FORMAT.md");
const inLanguage = (language: string, blocks = examples) =>
  blocks.filter(({ lang }) => lang === language).map(({ value }) => value);

/** The files the lesson examples point at. */
const assets = {
  "assets/packet.png": "",
  "assets/subnet-explorer.html": inLanguage("html")[0]!,
};

describe("every example in docs/FORMAT.md works", () => {
  const questions = inLanguage("yaml").filter((value) => value.startsWith("- type:"));

  test.each(questions)("question %#", async (source) => {
    expect((await loadQuestions(source)).problems).toEqual([]);
  });

  test("all question types have one", () => {
    const types = new Set(questions.map((source) => /type: (\w+)/.exec(source)![1]));
    expect([...types].sort()).toEqual([...questionTypes].sort());
  });

  test("lesson content", async () => {
    const body = inLanguage("markdown").filter((value) => !value.startsWith("---"));
    const { problems } = await loadLesson(body.join("\n\n"), assets);
    expect(problems.filter(({ code }) => code !== "unused-asset")).toEqual([]);
  });
});

describe("the skill", () => {
  const skill = ".claude/skills/course-author";
  const isQuestion = (value: string) => value.startsWith("- type:");

  test("every question it recommends is valid", async () => {
    const good = [
      ...inLanguage("yaml", codeIn(`${skill}/references/question-design.md`)),
      ...inLanguage("yaml", codeIn(`${skill}/examples/bad-vs-good.md`)),
    ].filter(isQuestion);
    expect(good.length).toBeGreaterThan(8);
    for (const source of good) {
      const { problems } = await loadQuestions(source);
      const errors = problems.filter(({ severity }) => severity === "error");
      expect(errors, source).toEqual([]);
    }
  });

  test("its concept map example is valid", () => {
    const [source] = inLanguage("yaml", codeIn(`${skill}/SKILL.md`));
    const yaml = new YamlFile(source!, "concepts.yaml");
    yaml.check(conceptsSchema, yaml.data);
    expect(yaml.problems).toEqual([]);
  });

  test("it points only at files that exist", () => {
    const pages = [
      "SKILL.md",
      ...readdirSync(`${skill}/references`).map((name) => `references/${name}`),
      "examples/ANNOTATED.md",
    ];
    for (const page of pages) {
      const text = readFileSync(`${skill}/${page}`, "utf8");
      for (const [, path] of text.matchAll(/`((?:references|examples|scripts)\/[\w./-]+)`/g)) {
        expect(existsSync(`${skill}/${path}`), `${page}: ${path}`).toBe(true);
      }
    }
  });

  test("its front matter fits the limits of the Agent Skills format", () => {
    const [, settings] = /^---\n([\s\S]+?)\n---/.exec(readFileSync(`${skill}/SKILL.md`, "utf8"))!;
    const { name, description } = new YamlFile(settings!, "SKILL.md").data as Record<
      string,
      string
    >;
    expect(name).toBe("course-author");
    expect(description!.length).toBeLessThanOrEqual(1024);
  });
});
