import { CalcError, CONSTANTS, tokenize, type FunctionName, type Token } from "./tokenize";

export type AngleUnit = "rad" | "deg";

export type Evaluation =
  { value: number; error?: undefined } | { value?: undefined; error: string };

export function evaluate(source: string, angle: AngleUnit = "rad"): Evaluation {
  try {
    const value = new Parser(tokenize(source), angle).parse();
    if (Number.isNaN(value)) return { error: "That has no value." };
    if (!Number.isFinite(value)) return { error: "That number is too big to show." };
    return { value };
  } catch (error) {
    if (error instanceof CalcError) return { error: error.message };
    throw error;
  }
}

const UNFINISHED = "This is not finished yet.";
const MAX_DEPTH = 200;

/**
 * expression = term (("+" | "-") term)*
 * term       = unary (("*" | "/" | "mod" | nothing) unary)*
 * unary      = ("-" | "+") unary | power
 * power      = percent ("^" unary)?
 * percent    = primary "%"*
 * primary    = number | constant | function "(" expression ")" | "(" expression ")"
 */
class Parser {
  private position = 0;
  private depth = 0;

  constructor(
    private readonly tokens: Token[],
    private readonly angle: AngleUnit,
  ) {}

  parse(): number {
    if (this.tokens.length === 0) throw new CalcError(UNFINISHED);
    const value = this.expression();
    if (this.isSymbol(")")) throw new CalcError("There is a closing bracket with no opening one.");
    if (this.peek()) throw new CalcError("Two numbers sit side by side. Put an operator between.");
    return value;
  }

  private expression(): number {
    let value = this.term();
    for (;;) {
      const sign = this.take("+") ? 1 : this.take("-") ? -1 : 0;
      if (sign === 0) return value;
      const next = sign * this.term();
      value = withoutNoise(value + next, next);
    }
  }

  private term(): number {
    let value = this.unary();
    for (;;) {
      if (this.take("*")) value *= this.unary();
      else if (this.take("/")) value = divide(value, this.unary());
      else if (this.take("mod")) value = modulo(value, this.unary());
      else if (this.startsImplicitFactor()) value *= this.power();
      else return value;
    }
  }

  private unary(): number {
    if (++this.depth > MAX_DEPTH) throw new CalcError("This is nested too deeply.");
    try {
      if (this.take("-")) return -this.unary();
      if (this.take("+")) return this.unary();
      return this.power();
    } finally {
      this.depth--;
    }
  }

  private power(): number {
    const base = this.percent();
    if (!this.take("^")) return base;
    const exponent = this.unary();
    if (base === 0 && exponent < 0) throw new CalcError("Dividing by zero has no answer.");
    const value = base ** exponent;
    if (Number.isNaN(value)) throw new CalcError("That power has no real answer.");
    return value;
  }

  private percent(): number {
    let value = this.primary();
    while (this.take("%")) value /= 100;
    return value;
  }

  private primary(): number {
    const token = this.peek();
    if (!token) throw new CalcError(UNFINISHED);
    if (token.kind === "number" || token.kind === "constant") {
      this.position++;
      return token.kind === "number" ? token.value : CONSTANTS[token.name];
    }
    if (token.kind === "function") {
      this.position++;
      if (!this.peek()) throw new CalcError(UNFINISHED);
      if (!this.isSymbol("(")) throw new CalcError(`Put brackets after ${token.name}.`);
      return this.call(token.name, this.group());
    }
    if (token.symbol === "(") return this.group();
    if (token.symbol === ")") throw new CalcError("There is nothing inside these brackets.");
    throw new CalcError(`There is a number missing before "${token.symbol}".`);
  }

  private group(): number {
    this.take("(");
    const value = this.expression();
    if (!this.take(")")) {
      throw new CalcError(this.peek() ? "Put an operator between these numbers." : UNFINISHED);
    }
    return value;
  }

  private call(name: FunctionName, x: number): number {
    const radians = this.angle === "deg" ? (x * Math.PI) / 180 : x;
    switch (name) {
      case "sqrt":
        if (x < 0) throw new CalcError("A negative number has no real square root.");
        return Math.sqrt(x);
      case "abs":
        return Math.abs(x);
      case "log":
      case "ln":
      case "log2":
        if (x <= 0) throw new CalcError(`${name} only works on numbers above zero.`);
        return name === "log" ? Math.log10(x) : name === "ln" ? Math.log(x) : Math.log2(x);
      case "sin":
        return withoutNoise(Math.sin(radians), radians);
      case "cos":
        return withoutNoise(Math.cos(radians), radians);
      case "tan":
        if (Math.abs(Math.cos(radians)) < 1e-15) throw new CalcError("tan has no value there.");
        return withoutNoise(Math.tan(radians), radians);
    }
  }

  private startsImplicitFactor(): boolean {
    const token = this.peek();
    return token?.kind === "constant" || token?.kind === "function" || this.isSymbol("(");
  }

  private peek(): Token | undefined {
    return this.tokens[this.position];
  }

  private isSymbol(symbol: string): boolean {
    const token = this.peek();
    return token?.kind === "operator" && token.symbol === symbol;
  }

  private take(symbol: string): boolean {
    if (!this.isSymbol(symbol)) return false;
    this.position++;
    return true;
  }
}

/** Turns the 5e-17 of `0.1 + 0.2 - 0.3` or the 1e-16 of `sin(pi)` into the 0 it stands for. */
const withoutNoise = (value: number, input: number) =>
  Math.abs(value) < Math.abs(input) * 1e-15 ? 0 : value;

function divide(a: number, b: number): number {
  if (b === 0) throw new CalcError("Dividing by zero has no answer.");
  return a / b;
}

/** The mathematical modulo: the result takes the sign of the divisor, so -1 mod 5 is 4. */
function modulo(a: number, b: number): number {
  if (b === 0) throw new CalcError("Dividing by zero has no answer.");
  return ((a % b) + b) % b;
}
