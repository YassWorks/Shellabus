import type { Report, Snippet } from "./report";

/** Parses every diagram and formula. The parsers are large, so they load only when needed. */
export async function checkSnippets(report: Report) {
  const diagrams = report.snippets.filter(({ kind }) => kind === "diagram");
  const formulas = report.snippets.filter(({ kind }) => kind === "formula");
  if (diagrams.length > 0) await checkDiagrams(report, diagrams);
  if (formulas.length > 0) await checkFormulas(report, formulas);
}

async function checkDiagrams(report: Report, diagrams: Snippet[]) {
  const { default: mermaid } = await import("mermaid");
  for (const { source, file, line } of diagrams) {
    if (source.trim() === "") {
      report.add(
        "error",
        "empty-diagram",
        { file, line },
        "This diagram is empty.",
        "Write the diagram, or remove the block.",
      );
      continue;
    }
    try {
      await mermaid.parse(source);
    } catch (error) {
      const [first = "", ...rest] = messageOf(error).split("\n");
      const inner = /^Error at line (\d+), column \d+: /.exec(first);
      report.add(
        "error",
        "broken-diagram",
        { file, line: line && inner ? line + Number(inner[1]) : line },
        `This diagram cannot be drawn: ${sentence(inner ? first.slice(inner[0].length) : first)}`,
        inner
          ? `The problem is in line ${inner[1]} of the diagram${near(rest)}.`
          : "Start it with a diagram type such as `flowchart LR` or `sequenceDiagram`.",
      );
    }
  }
}

async function checkFormulas(report: Report, formulas: Snippet[]) {
  const { default: katex } = await import("katex");
  for (const { source, file, line } of formulas) {
    try {
      katex.renderToString(source, { throwOnError: true, strict: "ignore", trust: false });
    } catch (error) {
      const message = messageOf(error).replace(/^KaTeX parse error: /, "");
      report.add(
        "error",
        "broken-formula",
        { file, line },
        `This formula cannot be shown: ${sentence(message)}`,
        `Check the LaTeX in \`${source.split("\n")[0]!.slice(0, 60)}\`.`,
      );
    }
  }
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));
const sentence = (text: string) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

/** The source line mermaid quotes under its message, written as `2 | A--`. */
function near(lines: string[]): string {
  const quoted = lines.map((line) => /^\s*\d+ \| (.+)$/.exec(line)?.[1]).find(Boolean);
  return quoted ? `: \`${quoted.trim()}\`` : "";
}
