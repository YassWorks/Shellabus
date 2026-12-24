export interface BlankText {
  /** The markdown with every blank replaced by one private-use character. */
  markdown: string;
  /** The accepted answers of each blank, in order. */
  blanks: string[][];
  /** Code point of the first blank's character. Blank `i` is `firstToken + i`. */
  firstToken: number;
  /** Problems with the `{{...}}` syntax, written for the author. */
  problems: string[];
}

const PRIVATE_USE_START = 0xe000;
const BLANK = /\\\{\{|\{\{([^\n]*?)\}\}(?!\})/g;

/**
 * Pulls `{{80|eighty}}` blanks out of the text before markdown sees it, so they survive inside
 * tables and code. Each blank becomes a single character, which no tokenizer can split.
 */
export function extractBlanks(source: string): BlankText {
  const blanks: string[][] = [];
  const problems: string[] = [];
  const firstToken = unusedToken(source);

  const markdown = source.replace(BLANK, (match, content: string | undefined) => {
    if (content === undefined) return "{{";
    const answers = splitAnswers(content);
    if (answers.some((answer) => answer === "")) {
      problems.push(`The blank \`${match}\` has an empty answer.`);
    }
    blanks.push(answers);
    return String.fromCodePoint(firstToken + blanks.length - 1);
  });

  const withoutEscapes = source.replace(BLANK, "");
  if (withoutEscapes.includes("{{")) problems.push("A `{{` is never closed with `}}`.");
  return { markdown, blanks, firstToken, problems };
}

/** Splits text on blank tokens: strings stay text, numbers are blank indices. */
export function splitOnBlanks(
  text: string,
  { firstToken, blanks }: Pick<BlankText, "firstToken" | "blanks">,
): (string | number)[] {
  const parts: (string | number)[] = [];
  let plain = "";
  for (const character of text) {
    const index = character.codePointAt(0)! - firstToken;
    if (index >= 0 && index < blanks.length) {
      if (plain) parts.push(plain);
      parts.push(index);
      plain = "";
    } else {
      plain += character;
    }
  }
  if (plain) parts.push(plain);
  return parts;
}

/** Splits on `|`, except where it is written as `\|`. */
function splitAnswers(content: string): string[] {
  return content.split(/(?<!\\)\|/).map((answer) => answer.replaceAll("\\|", "|").trim());
}

function unusedToken(source: string): number {
  let highest = PRIVATE_USE_START - 1;
  for (const character of source) {
    const code = character.codePointAt(0)!;
    if (code >= PRIVATE_USE_START && code <= 0xf8ff) highest = Math.max(highest, code);
  }
  return highest + 1;
}
