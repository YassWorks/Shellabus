"use client";

import { cn } from "cn";
import { Delete } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { isTyping } from "@/components/shortcuts";
import { Button } from "@/components/ui/button";
import { evaluate } from "@/core/calc/evaluate";
import type { CalculatorKey } from "@/core/calc/keys";
import { formatNumber } from "@/core/calc/number";
import { FUNCTIONS } from "@/core/calc/tokenize";
import type { QuestionProps } from "../component";
import { Mark, markedBox } from "../parts";
import { enabledKeys, expectedValue, type NumberAnswer, type NumberQuestion } from "./definition";

const OPERATORS: CalculatorKey[] = ["/", "^", "*", "(", "-", ")", "+"];
const EXTRAS: CalculatorKey[] = [
  "%",
  "mod",
  "sqrt",
  "abs",
  "pi",
  "e",
  "log",
  "ln",
  "log2",
  "sin",
  "cos",
  "tan",
];

const NAMES: Partial<Record<CalculatorKey, [symbol: string, name: string]>> = {
  "/": ["÷", "divide"],
  "*": ["×", "multiply"],
  "-": ["−", "minus"],
  "+": ["+", "plus"],
  "^": ["xʸ", "to the power of"],
  "(": ["(", "open bracket"],
  ")": [")", "close bracket"],
  ".": [".", "decimal point"],
  "%": ["%", "percent"],
  sqrt: ["√", "square root"],
  abs: ["|x|", "absolute value"],
  pi: ["π", "pi"],
};

const isWord = (key: string) => /^[a-z]/.test(key);
/** Functions open their bracket, and `mod` gets the spaces that make it readable. */
const inserted = (key: CalculatorKey) =>
  key === "mod" ? " mod " : isWord(key) && key !== "pi" && key !== "e" ? `${key}(` : key;

/** The expression with the symbols people write by hand. */
const pretty = (expression: string) =>
  expression
    .replaceAll("sqrt", "√")
    .replaceAll("pi", "π")
    .replaceAll("*", " × ")
    .replaceAll("/", " ÷ ")
    .replaceAll("+", " + ")
    .replaceAll("-", " − ");

/** Removes the last key press: a digit, a symbol or a whole word. */
const withoutLast = (expression: string) => expression.replace(LAST_KEY, "");
const LAST_KEY = new RegExp(`(?:(?:${FUNCTIONS.join("|")})\\(|\\s*mod\\s*|pi|.)$`);

/** A clicked key does not take the focus, so Enter still checks the answer. */
const keepFocus = (event: React.MouseEvent) => event.preventDefault();

export function NumberInput({
  question,
  answer,
  onAnswer,
  grade,
  isVisible,
}: QuestionProps<NumberQuestion, NumberAnswer>) {
  const [preview, setPreview] = useState<string>();
  const keys = enabledKeys(question);
  const isLocked = grade !== undefined;
  const expected = formatNumber(expectedValue(question));

  const change = (expression: string) => {
    setPreview(undefined);
    onAnswer(expression);
  };

  const showResult = () => {
    const { value, error } = evaluate(answer, question.angle);
    setPreview(error ?? `= ${formatNumber(value!)}`);
  };

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (isLocked || !isVisible || isTyping(event)) return;
    if (event.key === "Backspace") change(withoutLast(answer));
    else if (event.key === "=") showResult();
    // A comma is taken in, so that checking explains it instead of grading `3,14` as 314.
    else if (/^[\d,]$/.test(event.key) || keys.includes(event.key as CalculatorKey)) {
      change(answer + event.key);
    } else {
      // Words such as `sqrt` can be typed letter by letter, as long as one of the keys fits.
      const word = (/[a-z]*$/.exec(answer)?.[0] ?? "") + event.key;
      if (event.key.length !== 1 || !keys.some((key) => isWord(key) && key.startsWith(word)))
        return;
      change(answer + event.key);
    }
    event.preventDefault();
  });
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const display = useRef<HTMLOutputElement>(null);
  useEffect(() => {
    display.current?.scrollTo({ left: display.current.scrollWidth });
  }, [answer]);

  const operators = OPERATORS.filter((key) => keys.includes(key));
  const extras = EXTRAS.filter((key) => keys.includes(key));
  const hasPoint = keys.includes(".");

  return (
    <div className="max-w-md">
      <div
        className={cn(
          "flex min-h-20 items-center gap-2 rounded-xl border border-input bg-card py-2 ps-4 pe-2",
          grade && ["pe-4", markedBox(grade.correct)],
        )}
      >
        <div className="min-w-0 flex-1" dir="ltr">
          <output
            ref={display}
            aria-label="Calculator display"
            className="block min-h-8 overflow-x-auto font-mono text-2xl whitespace-nowrap"
          >
            {pretty(answer) || <span className="text-muted-foreground">0</span>}
            {question.unit && (
              <span className="ms-2 font-sans text-base text-muted-foreground">
                {question.unit}
              </span>
            )}
          </output>
          <p aria-live="polite" className="text-base text-muted-foreground">
            {preview}
          </p>
        </div>
        {grade ? (
          <Mark correct={grade.correct} />
        ) : (
          <>
            <Button
              variant="ghost"
              className="size-12"
              aria-label="Delete the last key"
              disabled={!answer}
              onMouseDown={keepFocus}
              onClick={() => change(withoutLast(answer))}
            >
              <Delete className="size-5" />
            </Button>
            <Button
              variant="ghost"
              className="size-12 text-base"
              aria-label="Clear"
              disabled={!answer}
              onMouseDown={keepFocus}
              onClick={() => change("")}
            >
              C
            </Button>
          </>
        )}
      </div>

      {grade && !grade.correct && (
        <p className="mt-3 text-base">
          <span className="text-muted-foreground">Correct answer:</span>{" "}
          <span className="font-medium text-success">
            {expected} {question.unit}
          </span>
        </p>
      )}

      {!isLocked && (
        <div className="mt-3 flex flex-col gap-2" dir="ltr">
          {extras.length > 0 && (
            <div className="grid grid-cols-6 gap-2">
              {extras.map((key) => (
                <Key key={key} name={key} quiet onPress={() => change(answer + inserted(key))} />
              ))}
            </div>
          )}
          <div className="grid grid-cols-[3fr_2fr] gap-2">
            <div className="grid grid-cols-3 gap-2">
              {["7", "8", "9", "4", "5", "6", "1", "2", "3", "0"].map((digit) => (
                <Key
                  key={digit}
                  name={digit}
                  className={digit === "0" ? (hasPoint ? "col-span-2" : "col-span-3") : undefined}
                  onPress={() => change(answer + digit)}
                />
              ))}
              {hasPoint && <Key name="." onPress={() => change(`${answer}.`)} />}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {operators.map((key) => (
                <Key key={key} name={key} quiet onPress={() => change(answer + inserted(key))} />
              ))}
              <Key
                name="="
                quiet
                className={operators.length % 2 === 0 ? "col-span-2" : undefined}
                onPress={showResult}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Key({
  name,
  quiet,
  className,
  onPress,
}: {
  name: string;
  /** Operators and functions sit back a little, so the digits stand out. */
  quiet?: boolean;
  className?: string;
  onPress(): void;
}) {
  const [symbol, label] = NAMES[name as CalculatorKey] ?? [
    name,
    name === "=" ? "Show the result" : name,
  ];
  return (
    <Button
      variant={quiet ? "outline" : "secondary"}
      onMouseDown={keepFocus}
      onClick={onPress}
      className={cn("h-full min-h-13 w-full px-1 font-mono text-lg", className)}
    >
      <span aria-hidden>{symbol}</span>
      <span className="sr-only">{label}</span>
    </Button>
  );
}
