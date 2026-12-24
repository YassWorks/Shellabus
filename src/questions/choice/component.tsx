"use client";

import { cn } from "cn";
import { useEffect, useId } from "react";
import { Markdown } from "@/components/content/markdown";
import { isTyping } from "@/components/shortcuts";
import type { QuestionProps } from "../component";
import { Mark, markedBox } from "../parts";
import { allowsSeveral, optionOrder, type ChoiceAnswer, type ChoiceQuestion } from "./definition";

export function Choice({
  question,
  answer,
  onAnswer,
  seed,
  grade,
  isVisible,
}: QuestionProps<ChoiceQuestion, ChoiceAnswer>) {
  const name = useId();
  const several = allowsSeveral(question);
  const order = optionOrder(question, seed);
  const isLocked = grade !== undefined;

  const toggle = (index: number) => {
    if (!several) onAnswer([index]);
    else if (answer.includes(index)) onAnswer(answer.filter((entry) => entry !== index));
    else onAnswer([...answer, index]);
  };

  useEffect(() => {
    if (isLocked || !isVisible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event)) return;
      const index = order[Number(event.key) - 1];
      if (index !== undefined) toggle(index);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <fieldset disabled={isLocked} className="flex flex-col gap-2.5">
      <legend className="mb-3 text-base text-muted-foreground">
        {several ? "Select all that apply" : "Pick one"}
      </legend>
      {order.map((index, position) => {
        const { text, why, correct } = question.options[index]!;
        const isChosen = answer.includes(index);
        const isRight = isLocked && correct;
        const isWrong = isLocked && isChosen && !correct;
        return (
          <label
            key={index}
            className={cn(
              "flex items-start gap-3 rounded-lg border border-input bg-card px-4 py-3 transition-colors has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              !isLocked &&
                "cursor-pointer hover:border-foreground/40 hover:bg-muted active:bg-muted",
              isChosen && !isLocked && "border-foreground bg-muted",
              (isRight || isWrong) && markedBox(isRight),
              isLocked && !isRight && !isWrong && "opacity-70",
            )}
          >
            <span className="flex h-[1.7em] shrink-0 items-center">
              {isRight || isWrong ? (
                <Mark correct={isRight} />
              ) : (
                <span
                  className={cn(
                    "grid size-5 place-items-center border-2 transition-colors",
                    several ? "rounded-sm" : "rounded-full",
                    isChosen ? "border-foreground" : "border-muted-foreground/60",
                  )}
                >
                  {isChosen && (
                    <span
                      className={cn(
                        "size-2.5 bg-foreground",
                        several ? "rounded-xs" : "rounded-full",
                      )}
                    />
                  )}
                </span>
              )}
            </span>
            <input
              type={several ? "checkbox" : "radio"}
              name={name}
              checked={isChosen}
              onChange={() => toggle(index)}
              className="sr-only"
            />
            <span className="min-w-0 flex-1">
              <Markdown source={text} isPiece />
              {isRight && (
                <span className="mt-1 block text-sm font-medium text-success">
                  {isChosen ? "Your answer, and correct" : "Correct answer"}
                </span>
              )}
              {isWrong && (
                <span className="mt-1 block text-sm font-medium text-destructive">Your answer</span>
              )}
              {isLocked && why && <Markdown source={why} className="mt-1 text-muted-foreground" />}
            </span>
            {!isLocked && position < 9 && (
              <kbd
                aria-hidden
                className="hidden h-[1.7em] items-center font-mono text-sm text-muted-foreground pointer-fine:flex"
              >
                {position + 1}
              </kbd>
            )}
          </label>
        );
      })}
    </fieldset>
  );
}
