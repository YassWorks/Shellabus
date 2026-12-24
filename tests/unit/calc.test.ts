import { describe, expect, test } from "vitest";
import { evaluate } from "@/core/calc/evaluate";
import { absoluteTolerance, formatNumber, isWithin } from "@/core/calc/number";

const value = (source: string, angle?: "rad" | "deg") => evaluate(source, angle).value;

describe("evaluate", () => {
  test.each([
    ["1 + 2 * 3", 7],
    ["(1 + 2) * 3", 9],
    ["10 - 3 - 2", 5],
    ["100 / 10 / 2", 5],
    ["-2^2", -4],
    ["(-2)^2", 4],
    ["2^3^2", 512],
    ["2^-2", 0.25],
    ["2(3+1)", 8],
    ["2pi", 2 * Math.PI],
    ["(2)(3)", 6],
    ["2sqrt(16)", 8],
    ["1/2pi", Math.PI / 2],
    ["50%", 0.5],
    ["200 * 10%", 20],
    ["50%^2", 0.25],
    ["10 mod 3", 1],
    ["-1 mod 5", 4],
    ["abs(-4)", 4],
    ["log(1000)", 3],
    ["ln(e)", 1],
    ["log2(256)", 8],
    [".5 + 1.", 1.5],
    ["6 × 7 ÷ 2 − 1", 20],
    ["0^0", 1],
    ["--3", 3],
    ["2 - -3", 5],
  ])("%s = %d", (source, expected) => {
    expect(value(source)).toBeCloseTo(expected, 12);
  });

  test("uses radians unless told otherwise", () => {
    expect(value("sin(pi/2)")).toBeCloseTo(1);
    expect(value("sin(90)", "deg")).toBeCloseTo(1);
    expect(value("cos(60)", "deg")).toBeCloseTo(0.5);
  });

  test.each([
    ["", "not finished"],
    ["2+", "not finished"],
    ["(2+3", "not finished"],
    ["sqrt", "not finished"],
    ["sqrt(", "not finished"],
    ["1/0", "zero"],
    ["5 mod 0", "zero"],
    ["0^-1", "zero"],
    ["sqrt(-1)", "square root"],
    ["(-8)^(1/3)", "real answer"],
    ["ln(0)", "above zero"],
    ["tan(90)", "no value"],
    ["2 3", "side by side"],
    ["(2)3", "side by side"],
    ["2)", "opening one"],
    ["()", "inside these brackets"],
    ["*3", "missing before"],
    ["sqrt 4", "brackets after sqrt"],
    ["2 & 3", "not something"],
    ["1,5", "without commas"],
    ["alert(1)", "not something"],
    ["10^999", "too big"],
  ])("%s explains the problem", (source, message) => {
    const result = evaluate(source, "deg");
    expect(result.value).toBeUndefined();
    expect(result.error).toContain(message);
  });

  test("survives absurd nesting", () => {
    expect(evaluate("(".repeat(50_000)).error).toContain("nested");
    expect(evaluate("-".repeat(50_000)).error).toContain("nested");
  });
});

describe("numbers", () => {
  test("hides floating point noise", () => {
    expect(formatNumber(value("0.1 + 0.2")!)).toBe("0.3");
    expect(formatNumber(2 ** 40)).toBe("1099511627776");
    expect(isWithin(value("0.1 + 0.2")!, 0.3, 0)).toBe(true);
    expect(value("sin(pi)")).toBe(0);
    expect(value("0.1 + 0.2 - 0.3")).toBe(0);
    expect(value("sin(10^-16)")).toBeCloseTo(1e-16, 30);
  });

  test("tiny answers are not all the same", () => {
    const charge = value("1.6 * 10^-19")!;
    expect(isWithin(value("16 * 10^-20")!, charge, 0)).toBe(true);
    expect(isWithin(0, charge, 0)).toBe(false);
    expect(isWithin(value("1.6 * 10^-18")!, charge, 0)).toBe(false);
  });

  test("compares whole numbers exactly, however large", () => {
    expect(isWithin(2 ** 40 - 1, 2 ** 40, 0)).toBe(false);
    expect(isWithin(2 ** 40, 2 ** 40, 0)).toBe(true);
  });

  test("applies absolute and relative tolerance", () => {
    expect(isWithin(3.15, Math.PI, absoluteTolerance("0.01", Math.PI))).toBe(true);
    expect(isWithin(3.16, Math.PI, absoluteTolerance("0.01", Math.PI))).toBe(false);
    expect(isWithin(202, 200, absoluteTolerance("1%", 200))).toBe(true);
    expect(isWithin(203, 200, absoluteTolerance("1%", 200))).toBe(false);
    expect(isWithin(-99, -100, absoluteTolerance("1%", -100))).toBe(true);
  });
});
