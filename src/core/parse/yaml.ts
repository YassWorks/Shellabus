import {
  isMap,
  isNode,
  isScalar,
  LineCounter,
  parseDocument,
  type Document,
  type YAMLError,
} from "yaml";
import type { z } from "zod";
import type { Problem } from "../problem";

type Path = PropertyKey[];

/** A parsed YAML file that can turn schema issues into problems with line numbers. */
export class YamlFile {
  readonly data: unknown = undefined;
  readonly problems: Problem[] = [];
  private readonly document: Document;
  private readonly lines = new LineCounter();

  /** `lineOffset` is the number of lines above the YAML when it is embedded in another file. */
  constructor(
    source: string,
    private readonly file: string,
    private readonly lineOffset = 0,
  ) {
    this.document = parseDocument(source, {
      schema: "failsafe",
      lineCounter: this.lines,
      logLevel: "error",
    });
    this.problems.push(...this.syntaxProblems(source));
    if (this.problems.length > 0) return;
    try {
      this.data = this.document.toJS();
      if (this.data === null || this.data === "") {
        this.problems.push({
          code: "empty-file",
          severity: "error",
          file,
          message: "This file is empty.",
          fix: "Fill it in, or delete it if you do not need it.",
        });
      }
    } catch {
      this.problems.push({
        code: "yaml-alias",
        severity: "error",
        file,
        message: "This file uses YAML anchors in a way that cannot be read.",
        fix: "Write the values out in full instead of using `&` and `*`.",
      });
    }
  }

  get isBroken(): boolean {
    return this.problems.length > 0;
  }

  /** Validates `value`, found at `path` in this file. Returns undefined when it has errors. */
  check<Schema extends z.ZodType>(
    schema: Schema,
    value: unknown,
    path: Path = [],
  ): z.output<Schema> | undefined {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    for (const issue of result.error.issues) {
      this.problems.push(...this.schemaProblems(issue, value, path));
    }
    return undefined;
  }

  lineOf(path: Path): number | undefined {
    for (let length = path.length; length >= 0; length--) {
      const node = this.document.getIn(path.slice(0, length), true);
      if (isNode(node) && node.range) return this.toLine(node.range[0]);
    }
    return undefined;
  }

  private lineOfKey(path: Path, key: string): number | undefined {
    const map = path.length > 0 ? this.document.getIn(path, true) : this.document.contents;
    if (!isMap(map)) return this.lineOf(path);
    const pair = map.items.find(({ key: node }) => isScalar(node) && String(node.value) === key);
    return isNode(pair?.key) && pair.key.range ? this.toLine(pair.key.range[0]) : this.lineOf(path);
  }

  private toLine(offset: number): number {
    return this.lines.linePos(offset).line + this.lineOffset;
  }

  private schemaProblems(issue: z.core.$ZodIssue, root: unknown, base: Path): Problem[] {
    const path = [...base, ...issue.path];
    if (issue.code === "unrecognized_keys") {
      const texts = issue.message.split("\n\n");
      return issue.keys.map((key, i) => ({
        ...splitText(texts[i]!),
        code: "unknown-key",
        severity: "error",
        file: this.file,
        line: this.lineOfKey(path, key),
      }));
    }
    if (issue.code === "invalid_union") {
      // The branch that only fails deeper inside is the one the author meant.
      const meant = issue.errors.find((branch) => branch.every(({ path }) => path.length > 0));
      if (meant) {
        return meant.flatMap((inner) =>
          this.schemaProblems({ ...inner, path: [...issue.path, ...inner.path] }, root, base),
        );
      }
    }
    const value = issue.path.reduce<unknown>(
      (current, key) => (current as Record<PropertyKey, unknown> | undefined)?.[key],
      root,
    );
    const text = issue.message.includes("\n")
      ? splitText(issue.message)
      : describeMismatch(issue, value, path);
    return [
      {
        ...text,
        code: value === undefined ? "missing-key" : "invalid-value",
        severity: "error",
        file: this.file,
        line: this.lineOf(path),
      },
    ];
  }

  private syntaxProblems(source: string): Problem[] {
    const { errors } = this.document;
    const tab = source.split("\n").findIndex((line) => /^ *\t/.test(line));
    if (errors.length > 0 && tab >= 0) {
      // A tab confuses every line after it, so the parser's own errors would only mislead.
      return [
        {
          code: "yaml-syntax",
          severity: "error",
          file: this.file,
          line: tab + 1 + this.lineOffset,
          message: "This line is indented with a tab.",
          fix: "Use spaces instead.",
        },
      ];
    }
    return errors.map((error) => this.syntaxProblem(error));
  }

  private syntaxProblem(error: YAMLError): Problem {
    const line = error.linePos?.[0].line;
    return {
      code: "yaml-syntax",
      severity: "error",
      file: this.file,
      line: line === undefined ? undefined : line + this.lineOffset,
      ...describeSyntaxError(error),
    };
  }
}

function splitText(text: string): { message: string; fix: string } {
  const [message = "", fix = ""] = text.split("\n");
  return { message, fix };
}

const QUOTE_FIX =
  "Put the value in quotes, or start it on the next line after a `|`. Values that contain `: ` or `{{` always need this.";

function describeSyntaxError(error: YAMLError): { message: string; fix: string } {
  switch (error.code) {
    case "DUPLICATE_KEY":
      return { message: "This key appears twice.", fix: "Keep only one of them." };
    case "BAD_INDENT":
      return { message: "The indentation is wrong here.", fix: "Line it up with its neighbors." };
    case "BAD_DQ_ESCAPE":
      return {
        message: "A backslash inside double quotes starts an escape YAML does not know.",
        fix: "Start the text on the next line after a `|` instead of using double quotes.",
      };
    case "BLOCK_AS_IMPLICIT_KEY":
    case "MULTILINE_IMPLICIT_KEY":
    case "UNEXPECTED_TOKEN":
    case "BAD_SCALAR_START":
      return { message: "YAML cannot read this value.", fix: QUOTE_FIX };
    case "MISSING_CHAR":
      return { message: "A quote, comma or bracket is missing.", fix: "Close what you opened." };
    default:
      return {
        message: `YAML cannot read this line (${error.message.split(/ at line |\n/)[0]}).`,
        fix: "Check the indentation and the quotes.",
      };
  }
}

function describeMismatch(
  issue: z.core.$ZodIssue,
  value: unknown,
  path: Path,
): { message: string; fix: string } {
  const key = [...path].reverse().find((part) => typeof part === "string");
  const name = key === undefined ? "This" : `\`${String(key)}\``;
  const expected = "expected" in issue ? String(issue.expected) : "";
  const wanted =
    expected === "array" ? "a list" : expected === "object" ? "a group of keys" : "text";

  if (value === undefined) {
    const last = path.at(-1);
    return {
      message: `The required key \`${String(last)}\` is missing.`,
      fix: `Add \`${String(last)}:\` here.`,
    };
  }
  if (issue.code === "invalid_type") {
    const fix =
      wanted === "text"
        ? QUOTE_FIX
        : wanted === "a list"
          ? "Start each entry with `- `, or write `[one, two]`."
          : "Write it as `key: value` lines.";
    return { message: `${name} should be ${wanted}, but it is ${describeValue(value)}.`, fix };
  }
  return { message: `${name} is not valid.`, fix: issue.message };
}

function describeValue(value: unknown): string {
  if (Array.isArray(value)) return "a list";
  if (value === "") return "empty";
  return typeof value === "object" ? "a group of keys" : "text";
}
