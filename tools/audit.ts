import { z } from "zod";
import { lessonsOf, type Course } from "@/core/course";
import { YamlFile } from "@/core/parse/yaml";
import type { Problem } from "@/core/problem";
import { ID_PATTERN } from "@/core/schema/course";
import { problemText, strict, text } from "@/core/schema/scalars";
import { closest } from "@/core/suggest";

const choiceOf = <const Values extends readonly [string, ...string[]]>(values: Values) =>
  z.enum(values, {
    error: problemText("This value is not allowed.", `Write one of: ${values.join(", ")}.`),
  });

const concept = strict({
  id: z.string().regex(ID_PATTERN, {
    error: problemText(
      "A concept ID may only use lowercase letters, digits and hyphens.",
      "Write something like `subnet-mask`.",
    ),
  }),
  name: text(),
  plain: text().meta({ description: "The idea in one plain sentence." }),
  importance: choiceOf(["core", "supporting", "peripheral"]),
  origin: choiceOf(["source", "basics"]).meta({
    description: "`basics` marks something you added because the material assumes it.",
  }),
  reason: text().optional().meta({ description: "For `basics`: why the material needs it." }),
  sources: z.array(text()).optional(),
  needs: z.array(text()).default([]).meta({ description: "IDs of concepts to teach first." }),
  misconceptions: z.array(text()).default([]),
  taught_in: text().optional().meta({ description: "A lesson, such as `basics/subnets`." }),
  tested_in: z
    .array(text())
    .default([])
    .meta({ description: "Questions, such as `basics/subnets#2`." }),
  cut: text().optional().meta({ description: "Why the course leaves this out." }),
});

export const conceptsSchema = z.array(concept);
type Concept = z.output<typeof concept>;

const FILE = "concepts.yaml";

interface AuditInput {
  /** The text of `concepts.yaml`. */
  concepts: string;
  course: Course;
  /** The text of `report.md`, where core concepts that were cut must be mentioned. */
  report: string;
}

/** Checks that the concept map and the course tell the same story, and that questions vary. */
export function audit({ concepts: source, course, report }: AuditInput): Problem[] {
  const yaml = new YamlFile(source, FILE);
  const concepts = yaml.isBroken ? undefined : yaml.check(conceptsSchema, yaml.data);
  if (!concepts) return yaml.problems;
  return [...new Audit(concepts, course, report, yaml).run(), ...findMonotony(course)];
}

/** Reports the third of three questions in a row that have the same type. */
function findMonotony(course: Course): Problem[] {
  return lessonsOf(course).flatMap(({ id, questions }) => {
    const isThird = (i: number) =>
      questions[i]!.type === questions[i - 1]?.type &&
      questions[i]!.type === questions[i - 2]?.type;
    return questions.flatMap(({ type }, i) =>
      isThird(i)
        ? [
            {
              code: "same-type-in-a-row",
              severity: "error" as const,
              file: "course",
              message: `\`${id}#${i + 1}\` is the third \`${type}\` question in a row.`,
              fix: "Move a question of another type in between, or change its type.",
            },
          ]
        : [],
    );
  });
}

class Audit {
  private readonly problems: Problem[] = [];
  private readonly byId: Map<string, Concept>;
  /** The position of each lesson in the course, and how many questions it has. */
  private readonly lessons: Map<string, { position: number; questions: number }>;

  constructor(
    private readonly concepts: Concept[],
    course: Course,
    private readonly report: string,
    private readonly yaml: YamlFile,
  ) {
    this.byId = new Map(concepts.map((entry) => [entry.id, entry]));
    this.lessons = new Map(
      lessonsOf(course).map(({ id, questions }, position) => [
        id,
        { position, questions: questions.length },
      ]),
    );
  }

  run(): Problem[] {
    this.concepts.forEach((entry, index) => {
      this.checkIdentity(entry, index);
      this.checkTeaching(entry, index);
      this.checkNeeds(entry, index);
      this.checkTesting(entry, index);
    });
    this.checkCycles();
    return this.problems;
  }

  private add(index: number, key: string, code: string, message: string, fix: string) {
    this.problems.push({
      code,
      severity: "error",
      file: FILE,
      line: this.yaml.lineOf([index, key]),
      message: `\`${this.concepts[index]!.id}\`: ${message}`,
      fix,
    });
  }

  private checkIdentity({ id, origin, reason, sources }: Concept, index: number) {
    if (this.concepts.findIndex((other) => other.id === id) !== index) {
      this.add(index, "id", "duplicate-concept", "this ID is used twice.", "Merge or rename them.");
    }
    if (origin === "basics" && !reason) {
      this.add(
        index,
        "origin",
        "basics-reason",
        "this was added to the material without a reason.",
        "Add `reason:` and say what cannot be understood without it.",
      );
    }
    if (origin === "source" && !sources?.length) {
      this.add(
        index,
        "origin",
        "no-sources",
        "nothing says where this comes from.",
        "Add `sources:` with a file and a page, or mark it `origin: basics`.",
      );
    }
  }

  private checkTeaching({ id, name, importance, taught_in, cut }: Concept, index: number) {
    if (cut && taught_in) {
      this.add(
        index,
        "cut",
        "cut-and-taught",
        "this is marked as cut, but also as taught.",
        "Remove `cut` or `taught_in`.",
      );
    } else if (cut) {
      const mentioned = [id, name].some((word) =>
        this.report.toLowerCase().includes(word.toLowerCase()),
      );
      if (importance === "core" && !mentioned) {
        this.add(
          index,
          "cut",
          "core-cut",
          "a core concept was cut, and `report.md` does not mention it.",
          `Teach it, or tell the user about "${name}" in \`report.md\`.`,
        );
      }
    } else if (!taught_in) {
      this.add(
        index,
        "id",
        "not-taught",
        "this is neither taught nor cut.",
        "Add `taught_in:` with a lesson, or `cut:` with a reason.",
      );
    } else if (!this.lessons.has(taught_in)) {
      this.add(
        index,
        "taught_in",
        "unknown-lesson",
        `there is no lesson \`${taught_in}\`.`,
        this.suggestLesson(taught_in),
      );
    }
  }

  private checkNeeds({ needs, taught_in, cut }: Concept, index: number) {
    if (cut) return;
    const position = this.lessons.get(taught_in ?? "")?.position;
    for (const need of needs) {
      const required = this.byId.get(need);
      if (!required) {
        const match = closest(need, this.byId.keys());
        this.add(
          index,
          "needs",
          "unknown-prerequisite",
          `it needs \`${need}\`, which is not in the map.`,
          match ? `Did you mean \`${match}\`?` : "Add that concept to the map.",
        );
        continue;
      }
      if (required.cut) {
        this.add(
          index,
          "needs",
          "cut-prerequisite",
          `it needs \`${need}\`, which was cut.`,
          "Teach the prerequisite, or cut both.",
        );
        continue;
      }
      const requiredPosition = this.lessons.get(required.taught_in ?? "")?.position;
      if (position === undefined || requiredPosition === undefined) continue;
      if (requiredPosition > position) {
        this.add(
          index,
          "needs",
          "late-prerequisite",
          `it is taught in \`${taught_in}\`, before its prerequisite \`${need}\` in \`${required.taught_in}\`.`,
          "Teach the prerequisite first.",
        );
      }
    }
  }

  private checkTesting(entry: Concept, index: number) {
    const { importance, taught_in, tested_in, cut } = entry;
    if (cut) return;
    const taughtAt = this.lessons.get(taught_in ?? "")?.position;
    const valid = new Set<string>();

    for (const reference of tested_in) {
      const [, lessonId = "", number = ""] = /^(.+)#(\d+)$/.exec(reference) ?? [];
      const lesson = this.lessons.get(lessonId);
      if (!lesson) {
        this.add(
          index,
          "tested_in",
          "unknown-question",
          `\`${reference}\` does not point at a question.`,
          lessonId ? this.suggestLesson(lessonId) : "Write it as `chapter/lesson#2`.",
        );
        continue;
      }
      if (Number(number) < 1 || Number(number) > lesson.questions) {
        this.add(
          index,
          "tested_in",
          "unknown-question",
          `\`${lessonId}\` has ${lesson.questions} questions, so \`${reference}\` does not exist.`,
          "Correct the number. The first question is `#1`.",
        );
        continue;
      }
      if (taughtAt !== undefined && lesson.position < taughtAt) {
        this.add(
          index,
          "tested_in",
          "tested-early",
          `\`${reference}\` tests this before \`${taught_in}\` teaches it.`,
          "Move the question to a later lesson.",
        );
      }
      valid.add(reference);
    }

    const wanted = importance === "core" ? 2 : importance === "supporting" ? 1 : 0;
    if (valid.size < wanted) {
      this.add(
        index,
        "tested_in",
        "not-tested",
        `this ${importance} concept is tested ${valid.size === 0 ? "nowhere" : "only once"}.`,
        wanted === 2
          ? "Core concepts need at least two questions, ideally one in a later lesson."
          : "Add a question that uses it.",
      );
    }
  }

  private checkCycles() {
    const done = new Set<string>();
    const walk = (id: string, trail: string[]) => {
      const start = trail.indexOf(id);
      if (start >= 0) {
        const index = this.concepts.findIndex((entry) => entry.id === id);
        this.add(
          index,
          "needs",
          "circular-prerequisite",
          `these concepts need each other: ${[...trail.slice(start), id].join(" -> ")}.`,
          "Remove one of the links, or merge the concepts.",
        );
        return;
      }
      if (done.has(id)) return;
      for (const need of this.byId.get(id)?.needs ?? []) walk(need, [...trail, id]);
      done.add(id);
    };
    for (const { id } of this.concepts) walk(id, []);
  }

  private suggestLesson(id: string): string {
    const match = closest(id, this.lessons.keys());
    return match
      ? `Did you mean \`${match}\`?`
      : `Lessons are written as \`chapter/lesson\` without numbers.`;
  }
}
