import { beforeEach, describe, expect, test, vi } from "vitest";
import { completionOf, milestoneFor, resumeLesson, type Course } from "@/core/course";
import {
  backupKey,
  EMPTY_PROGRESS,
  exportProgress,
  parseProgressFile,
  progressKey,
  readProgress,
  removeProgress,
  writeProgress,
} from "@/storage/progress";

class MemoryStorage implements Storage {
  private readonly items = new Map<string, string>();
  get length() {
    return this.items.size;
  }
  key = (index: number) => [...this.items.keys()][index] ?? null;
  getItem = (key: string) => this.items.get(key) ?? null;
  setItem = (key: string, value: string) => void this.items.set(key, value);
  removeItem = (key: string) => void this.items.delete(key);
  clear = () => this.items.clear();
}

let storage: Storage;
beforeEach(() => {
  storage = new MemoryStorage();
});

const course: Course = {
  id: "demo",
  title: "Demo",
  description: "",
  language: "en",
  direction: "ltr",
  chapters: [
    {
      id: "a",
      title: "A",
      lessons: ["a/one", "a/two", "a/three"].map((id) => ({
        id,
        title: id,
        markdown: "",
        questions: [],
      })),
    },
  ],
};

describe("saving", () => {
  test("completed lessons and the last position build up", () => {
    writeProgress(storage, "demo", { last: "a/one" });
    writeProgress(storage, "demo", { completed: ["a/one"] });
    writeProgress(storage, "demo", { completed: ["a/one", "a/two"], last: "a/two" });
    expect(readProgress(storage, "demo")).toEqual({
      v: 1,
      completed: ["a/one", "a/two"],
      last: "a/two",
    });
  });

  test("a stale tab adds to what another tab saved", () => {
    const stale = readProgress(storage, "demo");
    writeProgress(storage, "demo", { completed: ["a/one"] });
    expect(stale).toEqual(EMPTY_PROGRESS);
    expect(writeProgress(storage, "demo", { completed: ["a/two"] }).completed).toEqual([
      "a/one",
      "a/two",
    ]);
  });

  test("courses do not share progress", () => {
    writeProgress(storage, "demo", { completed: ["a/one"] });
    expect(readProgress(storage, "other")).toEqual(EMPTY_PROGRESS);
    removeProgress(storage, "demo");
    expect(readProgress(storage, "demo")).toEqual(EMPTY_PROGRESS);
  });
});

test.each(["{", "null", "[]", '{"v":2,"completed":[]}', '{"v":1,"completed":[1]}', '{"v":1}'])(
  "corrupt data %s is backed up and replaced",
  (raw) => {
    storage.setItem(progressKey("demo"), raw);
    const onCorrupt = vi.fn();
    expect(readProgress(storage, "demo", onCorrupt)).toEqual(EMPTY_PROGRESS);
    expect(onCorrupt).toHaveBeenCalledOnce();
    expect(storage.getItem(backupKey("demo"))).toBe(raw);
    expect(readProgress(storage, "demo", onCorrupt)).toEqual(EMPTY_PROGRESS);
    expect(onCorrupt).toHaveBeenCalledOnce();
  },
);

describe("export and import", () => {
  test("a file can be read back and merged", () => {
    const progress = writeProgress(storage, "demo", { completed: ["a/one"], last: "a/two" });
    const file = parseProgressFile(exportProgress("demo", progress), "demo");
    expect(file).toEqual({ change: { completed: ["a/one"], last: "a/two" } });
  });

  test("other files and other courses are refused", () => {
    expect(parseProgressFile("hello", "demo")).toHaveProperty("error");
    expect(parseProgressFile('{"v":1,"completed":[]}', "demo")).toHaveProperty("error");
    const other = parseProgressFile(exportProgress("other", EMPTY_PROGRESS), "demo");
    expect(other).toEqual({ error: "This progress belongs to another course (other)." });
  });
});

describe("percentages and position", () => {
  const lessons = course.chapters[0]!.lessons;

  test("removed lessons are ignored but stay stored", () => {
    expect(completionOf(lessons, ["a/one", "a/gone"])).toEqual({ done: 1, total: 3, percent: 33 });
    expect(completionOf([], ["x"])).toEqual({ done: 0, total: 0, percent: 0 });
    expect(completionOf(lessons, ["a/one", "a/two", "a/three"]).percent).toBe(100);
  });

  test("opening a course goes to the last lesson, then the first open one, then the first", () => {
    const at = (completed: string[], last?: string) =>
      resumeLesson(course, { completed, last })?.id;
    expect(at(["a/one"], "a/three")).toBe("a/three");
    expect(at(["a/one"], "a/gone")).toBe("a/two");
    expect(at([])).toBe("a/one");
    expect(at(["a/one", "a/two", "a/three"])).toBe("a/one");
  });

  test("each lesson, chapter and course is celebrated once", () => {
    const chapter = (id: string, ...names: string[]) => ({
      ...course.chapters[0]!,
      id,
      lessons: names.map((name) => ({ ...lessons[0]!, id: `${id}/${name}` })),
    });
    const two = { ...course, chapters: [chapter("a", "one", "two"), chapter("b", "one")] };
    expect(milestoneFor(two, [], "a/one")).toBe("lesson");
    expect(milestoneFor(two, ["a/one"], "a/two")).toBe("chapter");
    expect(milestoneFor(two, ["a/one", "b/one"], "a/two")).toBe("course");
    expect(milestoneFor(two, ["a/one", "a/two"], "a/two")).toBeUndefined();
  });
});
