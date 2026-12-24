/** Every calculator key besides the digits, clear and delete, which are always there. */
export const CALCULATOR_KEYS = [
  ".",
  "+",
  "-",
  "*",
  "/",
  "^",
  "(",
  ")",
  "sqrt",
  "%",
  "mod",
  "abs",
  "log",
  "ln",
  "log2",
  "sin",
  "cos",
  "tan",
  "pi",
  "e",
] as const;

export type CalculatorKey = (typeof CALCULATOR_KEYS)[number];

export const BASIC_KEYS = CALCULATOR_KEYS.slice(0, 8);
