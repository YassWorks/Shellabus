export const FUNCTIONS = ["sqrt", "abs", "log2", "log", "ln", "sin", "cos", "tan"] as const;
export const CONSTANTS = { pi: Math.PI, e: Math.E } as const;

export type FunctionName = (typeof FUNCTIONS)[number];
export type ConstantName = keyof typeof CONSTANTS;

export type Token =
  | { kind: "number"; value: number }
  | { kind: "constant"; name: ConstantName }
  | { kind: "function"; name: FunctionName }
  | { kind: "operator"; symbol: "+" | "-" | "*" | "/" | "^" | "%" | "mod" | "(" | ")" };

/** A calm, learner-facing message about an expression that has no value. */
export class CalcError extends Error {}

const SYNONYMS: Record<string, string> = { "×": "*", "·": "*", "÷": "/", "−": "-", π: "pi" };
const NUMBER = /^(\d+(\.\d*)?|\.\d+)/;
const WORD = new RegExp(`^(${[...FUNCTIONS, "mod", ...Object.keys(CONSTANTS)].join("|")})`);
const SYMBOL = /^[-+*/^%()]/;

export function tokenize(source: string): Token[] {
  let rest = source.replace(/[×·÷−π]/g, (symbol) => SYNONYMS[symbol]!).trimStart();
  const tokens: Token[] = [];
  while (rest) {
    const [match] = NUMBER.exec(rest) ?? WORD.exec(rest) ?? SYMBOL.exec(rest) ?? [];
    if (rest.startsWith(",")) {
      throw new CalcError("Write 3.14 with a point, and large numbers without commas.");
    }
    if (!match) throw new CalcError(`"${[...rest][0]}" is not something this calculator knows.`);
    tokens.push(toToken(match));
    rest = rest.slice(match.length).trimStart();
  }
  return tokens;
}

function toToken(match: string): Token {
  if (NUMBER.test(match)) return { kind: "number", value: Number(match) };
  if (match in CONSTANTS) return { kind: "constant", name: match as ConstantName };
  if ((FUNCTIONS as readonly string[]).includes(match)) {
    return { kind: "function", name: match as FunctionName };
  }
  return { kind: "operator", symbol: match as "+" };
}
