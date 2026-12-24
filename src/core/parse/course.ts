import type { z } from "zod";
import { definitionFor, definitions, questionTypes, type Question } from "@/questions/registry";
import type { Chapter, Course, CourseFiles, Lesson } from "../course";
import { orderFolders } from "../ids/ids";
import { hasErrors, type Problem } from "../problem";
import { chapterSchema, courseSchema, lessonSchema } from "../schema/course";
import { closest } from "../suggest";
import { checkAsset, checkHtmlFile } from "../validate/assets";
import { checkMarkdown } from "../validate/markdown";
import { Report } from "../validate/report";
import { checkSnippets } from "../validate/snippets";
import { YamlFile } from "./yaml";

export interface LoadedCourse {
  /** Present only when there are no errors. */
  course?: Course;
  problems: Problem[];
}

const MAX_LESSON_WORDS = 1200;

/** Reads and validates a whole course. The app and the course tool both go through here. */
export async function loadCourse(files: CourseFiles): Promise<LoadedCourse> {
  const reader = new CourseReader(files);
  const course = reader.read();
  await checkSnippets(reader.report);
  const problems = reader.report.sorted();
  return hasErrors(problems) ? { problems } : { course, problems };
}

class CourseReader {
  readonly report: Report;
  private readonly known = new Set<string>();

  constructor(private readonly files: CourseFiles) {
    this.report = new Report(new Set(files.keys()));
  }

  read(): Course | undefined {
    const info = this.yaml("course.yaml", courseSchema);
    if (info?.cover) {
      checkAsset(this.report, info.cover, "image", { file: "course.yaml", line: undefined });
    }
    const chapters = this.children("chapters").flatMap(({ folder, id }) => {
      const chapter = this.readChapter(`chapters/${folder}`, id);
      return chapter ? [chapter] : [];
    });
    if (chapters.length === 0 && !hasErrors(this.report.problems)) {
      this.report.add(
        "error",
        "no-chapters",
        { file: "chapters" },
        "This course has no chapters.",
        "Add a folder such as `chapters/01-basics` with a `chapter.yaml` and a lesson folder.",
      );
    }
    this.checkLeftovers();
    if (!info) return undefined;
    const { format: _format, ...rest } = info;
    return { ...rest, chapters };
  }

  private readChapter(path: string, id: string): Chapter | undefined {
    const info = this.yaml(`${path}/chapter.yaml`, chapterSchema);
    const folders = this.children(path);
    if (folders.length === 0) {
      this.report.add(
        "error",
        "no-lessons",
        { file: path },
        "This chapter has no lessons.",
        "Add a folder such as `01-first-lesson` with a `lesson.md`.",
      );
    }
    const lessons = folders.flatMap((lesson) => {
      const result = this.readLesson(`${path}/${lesson.folder}`, `${id}/${lesson.id}`);
      return result ? [result] : [];
    });
    return info && { id, ...info, lessons };
  }

  private readLesson(path: string, id: string): Lesson | undefined {
    const questions = this.readQuestions(`${path}/questions.yaml`);
    const file = `${path}/lesson.md`;
    const markdown = this.text(file);
    if (markdown === undefined) {
      this.report.add(
        "error",
        "missing-file",
        { file },
        "This lesson has no `lesson.md`.",
        "Add the file, or remove the folder.",
      );
      return undefined;
    }
    const toLine = (line: number) => line;
    const { words, isEmpty } = checkMarkdown(this.report, markdown, { file, toLine });
    if (isEmpty) {
      this.report.add(
        "warning",
        "empty-lesson",
        { file },
        "This lesson has no text.",
        "Write the lesson below the front matter.",
      );
    } else if (words > MAX_LESSON_WORDS) {
      this.report.add(
        "warning",
        "long-lesson",
        { file },
        `This lesson has ${words} words. Over ${MAX_LESSON_WORDS} is too long for one sitting.`,
        "Split it into two lessons.",
      );
    }
    const frontMatter = this.frontMatter(file, markdown);
    return frontMatter && { id, ...frontMatter, markdown, questions };
  }

  private frontMatter(file: string, markdown: string) {
    const match = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(\n|$)/.exec(markdown);
    if (!match) {
      this.report.add(
        "error",
        "front-matter",
        { file, line: 1 },
        "This lesson does not start with front matter.",
        "Start the file with `---`, a `title:` line and another `---`.",
      );
      return undefined;
    }
    const yaml = new YamlFile(match[1]!, file, 1);
    const data = yaml.isBroken ? undefined : yaml.check(lessonSchema, yaml.data);
    this.report.problems.push(...yaml.problems);
    return data;
  }

  private readQuestions(file: string): Question[] {
    const source = this.text(file);
    if (source === undefined) return [];
    const yaml = new YamlFile(source, file);
    const questions: Question[] = [];
    if (!yaml.isBroken) {
      if (Array.isArray(yaml.data)) {
        yaml.data.forEach((raw: unknown, index) => {
          const question = this.readQuestion(yaml, raw, index, file);
          if (question) questions.push(question);
        });
      } else {
        this.report.add(
          "error",
          "invalid-value",
          { file, line: 1 },
          "This file must be a list of questions.",
          "Start each question with `- type: ...` and do not nest them under a key.",
        );
      }
    }
    this.report.problems.push(...yaml.problems);
    return questions;
  }

  private readQuestion(
    yaml: YamlFile,
    raw: unknown,
    index: number,
    file: string,
  ): Question | undefined {
    const type = (raw as { type?: unknown } | null)?.type;
    if (typeof type !== "string" || !Object.hasOwn(definitions, type)) {
      const match = typeof type === "string" ? closest(type, questionTypes) : undefined;
      this.report.add(
        "error",
        "question-type",
        { file, line: yaml.lineOf([index, "type"]) },
        typeof type === "string"
          ? `There is no question type \`${type}\`.`
          : "This question has no `type`.",
        match ? `Did you mean \`${match}\`?` : `Use one of: ${questionTypes.join(", ")}.`,
      );
      return undefined;
    }
    const definition = definitionFor(type as Question["type"]);
    const question = yaml.check(definition.schema, raw, [index]) as Question | undefined;
    if (!question) return undefined;

    for (const { path, ...finding } of definition.review(question)) {
      this.report.problems.push({ ...finding, file, line: yaml.lineOf([index, ...path]) });
    }
    if (!question.explanation) {
      this.report.add(
        "warning",
        "missing-explanation",
        { file, line: yaml.lineOf([index]) },
        "This question has no explanation.",
        "Add `explanation:` and say why the answer is right.",
      );
    }
    const texts = (["prompt", "hint", "explanation"] as const).flatMap((key) =>
      question[key] ? [{ path: [key], text: question[key] }] : [],
    );
    for (const { path, text } of [...texts, ...definition.markdown(question)]) {
      const line = yaml.lineOf([index, ...path]);
      checkMarkdown(this.report, text, { file, toLine: () => line });
    }
    return question;
  }

  private yaml<Schema extends z.ZodType>(
    file: string,
    schema: Schema,
  ): z.output<Schema> | undefined {
    const source = this.text(file);
    if (source === undefined) {
      this.report.add(
        "error",
        "missing-file",
        { file },
        "This file is missing.",
        file === "course.yaml"
          ? "A course needs a `course.yaml` at its root, next to `chapters`."
          : "Add it with at least a `title:` line.",
      );
      return undefined;
    }
    const yaml = new YamlFile(source, file);
    const data = yaml.isBroken ? undefined : yaml.check(schema, yaml.data);
    this.report.problems.push(...yaml.problems);
    return data;
  }

  /** The text of a file with plain line endings, or undefined when it does not exist. */
  private text(file: string): string | undefined {
    this.known.add(file);
    const bytes = this.files.get(file);
    if (!bytes) return undefined;
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes).replaceAll("\r\n", "\n");
    } catch {
      this.report.add(
        "error",
        "encoding",
        { file },
        "This file is not UTF-8 text.",
        "Save it again with UTF-8 encoding.",
      );
      return "";
    }
  }

  private children(parent: string) {
    const names = new Set<string>();
    for (const path of this.files.keys()) {
      if (!path.startsWith(`${parent}/`)) continue;
      const [name, ...rest] = path.slice(parent.length + 1).split("/");
      if (rest.length > 0) names.add(name!);
    }
    const { folders, problems } = orderFolders([...names], parent);
    this.report.problems.push(...problems);
    return folders;
  }

  /** Reports files that nothing uses, which are usually typos. */
  private checkLeftovers() {
    for (const [path, bytes] of this.files) {
      if (this.known.has(path)) continue;
      if (path.startsWith("assets/")) {
        if (/\.html?$/i.test(path)) {
          checkHtmlFile(this.report, path, new TextDecoder().decode(bytes));
        }
        if (this.report.usedAssets.has(path)) continue;
        this.report.add(
          "warning",
          "unused-asset",
          { file: path },
          "Nothing uses this file.",
          "Use it in a lesson, or delete it.",
        );
        continue;
      }
      const name = path.split("/").at(-1)!;
      const match = closest(name, ["course.yaml", "chapter.yaml", "lesson.md", "questions.yaml"]);
      this.report.add(
        "warning",
        "unexpected-file",
        { file: path },
        "This file is not part of the course format and is ignored.",
        match && match !== name
          ? `Did you mean \`${match}\`?`
          : "Move it to `assets/` or delete it.",
      );
    }
  }
}
