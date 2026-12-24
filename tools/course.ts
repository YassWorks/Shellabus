import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { zipSync } from "fflate";
import { count } from "@/core/count";
import { lessonsOf, type Course, type CourseFiles } from "@/core/course";
import { loadCourse } from "@/core/parse/course";
import { collectFiles, normalizePath, readZip, type FileSet } from "@/core/parse/files";
import { groupByFile, hasErrors, type Problem } from "@/core/problem";
import { audit } from "./audit";
import { printAnswers, printReader, type Printer } from "./print";
import { starterCourse } from "./starter";

const USAGE = `Usage: node course.mjs <command>

  new <dir>              Create a valid starter course
  validate <dir or zip>  Run the same checks as the app
      --strict           Treat warnings as errors
      --json             Print the problems as JSON
  audit <workdir>        Check concepts.yaml against course/ and report.md
  reader <dir>           Write the course without answers, for a cold read
  answers <dir>          Write the matching answer key
      --only <lessons>   For reader and answers: a list such as basics/ports,basics/names
  pack <dir>            Validate strictly, then create the zip
      --out <path>       For reader, answers and pack: where to write the file

Exit codes: 0 success, 1 problems found, 2 wrong usage`;

class UsageError extends Error {}

type Options = { strict: boolean; json: boolean; out?: string; only?: string };

const commands: Record<string, (target: string, options: Options) => boolean | Promise<boolean>> = {
  new: createCourse,
  validate,
  audit: auditWorkdir,
  reader: (dir, options) => writeText(dir, "reader.md", printReader, options),
  answers: (dir, options) => writeText(dir, "answers.md", printAnswers, options),
  pack,
};

async function main(): Promise<number> {
  try {
    const { values, positionals } = readArguments();
    const [name, target, ...extra] = positionals;
    if (values.help || (!name && !target)) {
      console.log(USAGE);
      return values.help ? 0 : 2;
    }
    const command = Object.hasOwn(commands, name!) ? commands[name!] : undefined;
    if (!command) throw new UsageError(`There is no command "${name}".`);
    if (!target) throw new UsageError(`"${name}" needs a path.`);
    if (extra.length > 0) throw new UsageError(`Unexpected argument "${extra[0]}".`);
    return (await command(target, values)) ? 0 : 1;
  } catch (error) {
    if (!(error instanceof UsageError)) throw error;
    console.error(`${error.message}\n\n${USAGE}`);
    return 2;
  }
}

function readArguments() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        strict: { type: "boolean", default: false },
        json: { type: "boolean", default: false },
        out: { type: "string" },
        only: { type: "string" },
        help: { type: "boolean", short: "h", default: false },
      },
    });
  } catch (error) {
    throw new UsageError((error as Error).message);
  }
}

function createCourse(dir: string): boolean {
  const root = resolve(dir);
  if (stat(root) && (!stat(root)!.isDirectory() || readdirSync(root).length > 0)) {
    throw new UsageError(`${dir} already exists and is not empty.`);
  }
  const id = basename(root)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  for (const [path, text] of Object.entries(starterCourse(id || "my-course"))) {
    write(join(root, path), text);
  }
  console.log(`Created a starter course in ${root}`);
  return true;
}

async function validate(target: string, { strict, json }: Options): Promise<boolean> {
  const { course, problems } = await open(target);
  const ok = problems.length === 0 || (!strict && !hasErrors(problems));
  if (json) {
    console.log(JSON.stringify({ ok, problems }, null, 2));
  } else {
    printProblems(problems);
    if (course) console.log(summary(course));
  }
  return ok;
}

async function auditWorkdir(workdir: string): Promise<boolean> {
  const read = (name: string) => {
    const path = join(workdir, name);
    return stat(path)?.isFile() ? readFileSync(path, "utf8") : undefined;
  };
  const concepts = read("concepts.yaml");
  if (concepts === undefined) throw new UsageError(`${workdir} has no concepts.yaml.`);
  const course = await openValid(join(workdir, "course"));
  if (!course) return false;
  const problems = audit({ concepts, course, report: read("report.md") ?? "" });
  printProblems(problems);
  if (problems.length === 0) console.log("The concept map and the course agree.");
  return problems.length === 0;
}

async function writeText(
  dir: string,
  name: string,
  print: Printer,
  { out = beside(dir, name), only }: Options,
): Promise<boolean> {
  const course = await openValid(dir);
  if (!course) return false;
  write(out, print(course, chosenLessons(course, only)));
  console.log(`Wrote ${resolve(out)}`);
  return true;
}

/** The lessons named with `--only`, or all of them. */
function chosenLessons(course: Course, only?: string): Set<string> {
  const known = lessonsOf(course).map(({ id }) => id);
  if (only === undefined) return new Set(known);
  const ids = only.split(",").map((id) => id.trim());
  const unknown = ids.find((id) => !known.includes(id));
  if (unknown === undefined) return new Set(ids);
  throw new UsageError(`There is no lesson "${unknown}". Lessons are written as chapter/lesson.`);
}

async function pack(dir: string, { out }: Options): Promise<boolean> {
  const { files, course, problems } = await open(dir);
  printProblems(problems);
  if (!course || problems.length > 0) {
    console.log("Nothing was packed. Fix these problems first.");
    return false;
  }
  const path = out ?? beside(dir, join("dist", `${course.id}.zip`));
  // A fixed date makes the same course produce the same zip.
  const mtime = new Date(2000, 0, 1);
  write(path, zipSync(Object.fromEntries(files), { level: 9, mtime }));
  console.log(`${summary(course)}\nWrote ${resolve(path)}`);
  return true;
}

async function open(target: string): Promise<FileSet & { course?: Course }> {
  const { files, problems } = readFiles(target);
  if (problems.length > 0) return { files, problems };
  return { files, ...(await loadCourse(files)) };
}

/** Opens a course that must be free of errors. Prints them otherwise. */
async function openValid(dir: string): Promise<Course | undefined> {
  const { course, problems } = await open(dir);
  if (!course) printProblems(problems.filter(({ severity }) => severity === "error"));
  return course;
}

function readFiles(target: string): FileSet {
  const info = stat(target);
  if (!info) throw new UsageError(`${target} does not exist.`);
  if (info.isFile()) return readZip(readFileSync(target));
  return collectFiles(walk(target));
}

/** The files of a folder with paths relative to it. Hidden files and system junk are skipped. */
function walk(root: string, folder = ""): CourseFiles {
  const files = new Map<string, Uint8Array>();
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    const path = folder ? `${folder}/${entry.name}` : entry.name;
    if (normalizePath(path) === null) continue;
    if (entry.isDirectory()) for (const file of walk(root, path)) files.set(...file);
    else if (entry.isFile()) files.set(path, new Uint8Array(readFileSync(join(root, path))));
  }
  return files;
}

function printProblems(problems: Problem[]) {
  if (problems.length === 0) return;
  for (const [file, group] of groupByFile(problems)) {
    console.log(file || "The whole course");
    for (const { severity, line, message, fix } of group) {
      console.log(`  ${severity}${line ? `, line ${line}` : ""}: ${message} ${fix}`);
    }
    console.log("");
  }
  const errors = problems.filter(({ severity }) => severity === "error").length;
  console.log(`${count(errors, "error")}, ${count(problems.length - errors, "warning")}`);
}

function summary(course: Course): string {
  const lessons = lessonsOf(course);
  const questions = lessons.reduce((total, lesson) => total + lesson.questions.length, 0);
  return `"${course.title}": ${count(course.chapters.length, "chapter")}, ${count(lessons.length, "lesson")}, ${count(questions, "question")}`;
}

const stat = (path: string) => statSync(path, { throwIfNoEntry: false });
/** A path next to the course folder, which is where all output goes. */
const beside = (dir: string, name: string) => join(dirname(resolve(dir)), name);

function write(path: string, content: string | Uint8Array) {
  mkdirSync(dirname(resolve(path)), { recursive: true });
  writeFileSync(path, content);
}

process.exitCode = await main();
