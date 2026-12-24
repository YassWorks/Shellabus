export type Severity = "error" | "warning";

export interface Problem {
  code: string;
  severity: Severity;
  /** Path inside the course, or an empty string when the problem concerns the whole course. */
  file: string;
  line?: number;
  message: string;
  fix: string;
}

/** `file`, line N: message fix */
export function formatProblem(problem: Problem): string {
  const line = problem.line ? `, line ${problem.line}` : "";
  const where = problem.file ? `\`${problem.file}\`${line}: ` : "";
  return `${where}${problem.message} ${problem.fix}`.trim();
}

export function groupByFile(problems: Problem[]): [file: string, problems: Problem[]][] {
  const groups = new Map<string, Problem[]>();
  for (const problem of problems) {
    const group = groups.get(problem.file);
    if (group) group.push(problem);
    else groups.set(problem.file, [problem]);
  }
  return [...groups];
}

/** Plain text a user can paste into an AI agent that is fixing the course. */
export function problemsAsText(problems: Problem[]): string {
  const lines = ["Fix these problems in the course files:", ""];
  for (const { severity, code, ...rest } of problems) {
    lines.push(`- [${severity}: ${code}] ${formatProblem({ severity, code, ...rest })}`);
  }
  return lines.join("\n");
}

export function hasErrors(problems: Problem[]): boolean {
  return problems.some((problem) => problem.severity === "error");
}
