"use client";

import { cn } from "cn";
import { Input } from "@/components/ui/input";
import type { QuestionProps } from "../component";
import { Mark, markedBox } from "../parts";
import type { TextAnswer, TextQuestion } from "./definition";

export function Text({
  question,
  answer,
  onAnswer,
  grade,
}: QuestionProps<TextQuestion, TextAnswer>) {
  return (
    <div>
      <div className="relative">
        <Input
          value={answer}
          onChange={({ target }) => onAnswer(target.value)}
          readOnly={grade !== undefined}
          aria-label="Your answer"
          placeholder="Type your answer"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          className={cn(
            "h-12 px-4 text-lg md:text-lg",
            grade && ["pe-12", markedBox(grade.correct)],
          )}
        />
        {grade && <Mark correct={grade.correct} className="absolute end-4 top-3.5" />}
      </div>
      {grade && !grade.correct && (
        <p className="mt-3 text-base">
          <span className="text-muted-foreground">Correct answer:</span>{" "}
          <span className="font-medium text-success">{question.answers[0]}</span>
        </p>
      )}
    </div>
  );
}
