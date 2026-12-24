import { unzipSync } from "fflate";
import type { CourseFiles } from "../course";
import type { Problem } from "../problem";

export const LIMITS = {
  totalBytes: 200 * 1024 * 1024,
  fileBytes: 50 * 1024 * 1024,
  files: 5000,
};

export interface FileSet {
  files: CourseFiles;
  problems: Problem[];
}

const JUNK = /^(__MACOSX|Thumbs\.db|desktop\.ini|\..*)$/i;
const megabytes = (bytes: number) => `${Math.round(bytes / 1024 / 1024)} MB`;

const problem = (code: string, file: string, message: string, fix: string): Problem => ({
  code,
  severity: "error",
  file,
  message,
  fix,
});

/**
 * Some tools, such as the macOS Finder, write UTF-8 names without saying so. They then arrive with
 * one character per byte: `cafÃ©.png` for `café.png`.
 */
function repairName(name: string): string {
  const codes = Array.from({ length: name.length }, (_, i) => name.charCodeAt(i));
  if (codes.some((code) => code > 0xff)) return name;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(codes));
  } catch {
    return name;
  }
}

/** The path with `/` separators, null for system junk, or undefined when it leaves the course. */
export function normalizePath(path: string): string | null | undefined {
  const parts = path.normalize("NFC").replaceAll("\\", "/").split("/");
  if (parts[0] === "" || /^[a-z]:$/i.test(parts[0]!) || parts.includes("..")) return undefined;
  const clean = parts.filter((part) => part !== "" && part !== ".");
  return clean.some((part) => JUNK.test(part)) ? null : clean.join("/");
}

/** Counts files and bytes against the limits. */
class Budget {
  readonly problems: Problem[] = [];
  private files = 0;
  private bytes = 0;

  /** Returns whether the file fits. */
  spend(path: string, size: number): boolean {
    this.files++;
    this.bytes += size;
    if (size > LIMITS.fileBytes) {
      this.problems.push(
        problem(
          "file-too-large",
          path,
          `This file is ${megabytes(size)}, and the limit is ${megabytes(LIMITS.fileBytes)}.`,
          "Compress it or leave it out.",
        ),
      );
      return false;
    }
    return !this.isExceeded;
  }

  get isExceeded(): boolean {
    return this.files > LIMITS.files || this.bytes > LIMITS.totalBytes;
  }

  finish(): Problem[] {
    if (this.files > LIMITS.files) {
      this.problems.push(
        problem(
          "too-many-files",
          "",
          `This course has more than ${LIMITS.files} files.`,
          "Remove files the course does not use.",
        ),
      );
    }
    if (this.bytes > LIMITS.totalBytes) {
      this.problems.push(
        problem(
          "course-too-large",
          "",
          `This course is larger than ${megabytes(LIMITS.totalBytes)} when unpacked.`,
          "Compress the images or split the course.",
        ),
      );
    }
    return this.problems;
  }
}

const unsafePath = (path: string) =>
  problem(
    "unsafe-path",
    path,
    "This path points outside the course.",
    "Remove `..` and absolute paths.",
  );

/** Unpacks a course zip. Sizes are checked before anything is inflated, and again afterwards. */
export function readZip(bytes: Uint8Array): FileSet {
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    return {
      files: new Map(),
      problems: [problem("not-a-zip", "", "This is not a zip file.", "Choose a course `.zip`.")],
    };
  }
  const declared = new Budget();
  const unsafe: Problem[] = [];
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes, {
      filter: ({ name, size, originalSize }) => {
        if (/[\\/]$/.test(name)) return false;
        const path = normalizePath(repairName(name));
        if (path === undefined) unsafe.push(unsafePath(name));
        // A stored entry is copied at its packed size, whatever size it claims to unpack to.
        return typeof path === "string" && declared.spend(path, Math.max(size, originalSize));
      },
    });
  } catch {
    return {
      files: new Map(),
      problems: [
        problem("broken-zip", "", "This zip file is damaged.", "Download or create it again."),
      ],
    };
  }
  const problems = [...unsafe, ...declared.finish()];
  if (problems.length > 0) return { files: new Map(), problems };
  return collectFiles(
    Object.entries(entries).map(([name, content]) => [repairName(name), content] as const),
  );
}

/** Cleans up paths, checks real sizes and removes a single wrapper folder. */
export function collectFiles(
  entries: Iterable<readonly [path: string, bytes: Uint8Array]>,
): FileSet {
  const budget = new Budget();
  const problems: Problem[] = [];
  const files = new Map<string, Uint8Array>();
  for (const [name, bytes] of entries) {
    const path = normalizePath(name);
    if (path === undefined) problems.push(unsafePath(name));
    if (typeof path === "string" && budget.spend(path, bytes.length)) files.set(path, bytes);
  }
  problems.push(...budget.finish());
  return problems.length > 0 ? { files: new Map(), problems } : { files: unwrap(files), problems };
}

function unwrap(files: Map<string, Uint8Array>): Map<string, Uint8Array> {
  const roots = new Set([...files.keys()].map((path) => path.split("/")[0]!));
  const [root] = roots;
  if (roots.size !== 1 || !root || files.has(root) || /^(chapters|assets)$/.test(root)) {
    return files;
  }
  return new Map([...files].map(([path, bytes]) => [path.slice(root.length + 1), bytes]));
}
