import { strToU8, zipSync } from "fflate";
import { describe, expect, test } from "vitest";
import { LIMITS, normalizePath, readZip } from "@/core/parse/files";
import { codes } from "./helpers";

const zip = (files: Record<string, string>) =>
  zipSync(Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)])));

/** Rewrites the uncompressed size in every header, as a hostile zip would. */
function lieAboutSizes(bytes: Uint8Array, size: number): Uint8Array {
  const copy = bytes.slice();
  const view = new DataView(copy.buffer);
  for (let i = 0; i < copy.length - 4; i++) {
    const signature = view.getUint32(i, true);
    if (signature === 0x04034b50) view.setUint32(i + 22, size, true);
    if (signature === 0x02014b50) view.setUint32(i + 24, size, true);
  }
  return copy;
}

describe("paths", () => {
  test.each([
    ["a/b.md", "a/b.md"],
    ["a\\b.md", "a/b.md"],
    ["./a//b.md", "a/b.md"],
    ["../a", undefined],
    ["a/../../b", undefined],
    ["a\\..\\b", undefined],
    ["/etc/passwd", undefined],
    ["C:\\x", undefined],
    ["__MACOSX/a", null],
    ["a/.DS_Store", null],
    ["a/Thumbs.db", null],
    [".git/config", null],
  ])("%j becomes %j", (path, expected) => {
    expect(normalizePath(path)).toBe(expected);
  });
});

describe("zips", () => {
  test("reads files and drops system junk", () => {
    const { files, problems } = readZip(
      zip({ "course.yaml": "x", "__MACOSX/course.yaml": "x", "assets/.DS_Store": "x" }),
    );
    expect(problems).toEqual([]);
    expect([...files.keys()]).toEqual(["course.yaml"]);
  });

  test("strips one wrapper folder and accepts Windows paths", () => {
    const { files } = readZip(
      zip({ "my-course\\course.yaml": "x", "my-course\\assets\\a.png": "" }),
    );
    expect([...files.keys()]).toEqual(["course.yaml", "assets/a.png"]);
  });

  test("a wrapper folder is found next to macOS junk", () => {
    const { files } = readZip(zip({ "c/course.yaml": "x", "__MACOSX/c/._course.yaml": "x" }));
    expect([...files.keys()]).toEqual(["course.yaml"]);
  });

  test("a lone chapters folder is not a wrapper", () => {
    const { files } = readZip(zip({ "chapters/01-a/chapter.yaml": "x" }));
    expect([...files.keys()]).toEqual(["chapters/01-a/chapter.yaml"]);
  });

  test("rejects paths that leave the course", () => {
    expect(codes(readZip(zip({ "../evil": "x", "course.yaml": "x" })).problems)).toEqual([
      "unsafe-path",
    ]);
  });

  test("rejects files that are not zips or are damaged", () => {
    expect(codes(readZip(strToU8("hello")).problems)).toEqual(["not-a-zip"]);
    expect(codes(readZip(new Uint8Array()).problems)).toEqual(["not-a-zip"]);
    expect(codes(readZip(zip({ a: "x" }).slice(0, 40)).problems)).toEqual(["broken-zip"]);
  });

  test("checks declared sizes before inflating", () => {
    // Deflate shrinks at most 1032 times, so the lie needs data that does not compress.
    const noise = crypto.getRandomValues(new Uint8Array(60_000));
    const one = lieAboutSizes(zipSync({ "a.png": noise }), LIMITS.fileBytes + 1);
    expect(codes(readZip(one).problems)).toEqual(["file-too-large"]);
    const five = { a: noise, b: noise, c: noise, d: noise, e: noise };
    const many = lieAboutSizes(zipSync(five), 45 * 1024 * 1024);
    expect(codes(readZip(many).problems)).toEqual(["course-too-large"]);
  });

  test("a file that is larger than declared cannot fill memory", () => {
    const bytes = lieAboutSizes(zip({ a: "x".repeat(5_000_000) }), 10);
    const { files } = readZip(bytes);
    expect(files.get("a")?.length ?? 0).toBeLessThanOrEqual(10);
  });

  test("many small entries that share the same large content are counted in full", () => {
    const zipped = zipSync({ a: [new Uint8Array(5 * 1024 * 1024), { level: 0 }] });
    const bytes = lieAboutSizes(zipped, 1);
    const directory = new DataView(bytes.buffer).getUint32(bytes.length - 6, true);
    const end = bytes.length - 22;
    const headers = Array.from({ length: 41 }, (_, i) => {
      const header = bytes.slice(directory, end);
      header[46] = "0".charCodeAt(0) + i;
      return header;
    });
    const hostile = Buffer.concat([bytes.slice(0, directory), ...headers, bytes.slice(end)]);
    hostile.writeUInt16LE(headers.length, hostile.length - 14);
    hostile.writeUInt16LE(headers.length, hostile.length - 12);
    const before = process.memoryUsage().arrayBuffers;
    expect(codes(readZip(hostile).problems)).toEqual(["course-too-large"]);
    expect(process.memoryUsage().arrayBuffers - before).toBeLessThan(50 * 1024 * 1024);
  });

  test.each([
    ["without the UTF-8 mark", "assets/café.png", true],
    ["with an accent of its own", "assets/cafe\u0301.png", false],
  ])("reads names %s", (_, name, dropMark) => {
    const bytes = zip({ "course.yaml": "x", [name]: "x" });
    const view = new DataView(bytes.buffer);
    for (let i = 0; dropMark && i < bytes.length - 4; i++) {
      const signature = view.getUint32(i, true);
      if (signature === 0x04034b50) view.setUint16(i + 6, 0, true);
      if (signature === 0x02014b50) view.setUint16(i + 8, 0, true);
    }
    expect([...readZip(bytes).files.keys()]).toEqual(["course.yaml", "assets/café.png"]);
  });

  test("rejects too many files", () => {
    const files = Object.fromEntries(
      Array.from({ length: LIMITS.files + 1 }, (_, i) => [`assets/${i}`, ""]),
    );
    expect(codes(readZip(zip(files)).problems)).toEqual(["too-many-files"]);
  });
});
