import type { Problem, Severity } from "../problem";

/** A mermaid diagram or a formula, checked at the end because their parsers load on demand. */
export interface Snippet {
  kind: "diagram" | "formula";
  source: string;
  file: string;
  line?: number;
}

/** Collects everything found while a course is read. */
export class Report {
  readonly problems: Problem[] = [];
  readonly usedAssets = new Set<string>();
  readonly snippets: Snippet[] = [];

  constructor(readonly files: ReadonlySet<string>) {}

  add(
    severity: Severity,
    code: string,
    where: { file: string; line?: number },
    message: string,
    fix: string,
  ) {
    this.problems.push({ code, severity, ...where, message, fix });
  }

  /** Errors first shown where they are: by file, then by line. */
  sorted(): Problem[] {
    return this.problems.toSorted(
      (a, b) => a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0),
    );
  }
}
