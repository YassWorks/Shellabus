"use client";

import { cn } from "cn";
import { ArrowRight, Check, Lightbulb, X } from "lucide-react";
import { useEffect, useEffectEvent, useRef } from "react";
import { Markdown } from "@/components/content/markdown";
import { ErrorBoundary } from "@/components/error-boundary";
import { isTyping, usesEnter } from "@/components/shortcuts";
import { Button } from "@/components/ui/button";
import { questionComponents } from "@/questions/components";
import type { Grade } from "@/questions/definition";
import { definitionFor, type Question } from "@/questions/registry";
import { ScoreCard } from "./score-card";
import type { Attempt, Practice } from "./use-practice";

/** The question side of a lesson: one question at a time, then the score. */
export function PracticePane({
  practice,
  isVisible,
  isNewlyFinished,
  nextLesson,
}: {
  practice: Practice;
  /** Keyboard shortcuts only work while the pane is on screen. */
  isVisible: boolean;
  /** Whether this visit finished the lesson for the first time. */
  isNewlyFinished: boolean;
  nextLesson: { label: string; go(): void };
}) {
  const { questions, attempts, position, showsScore, isAllAnswered } = practice;
  const question = questions[position]!;
  const attempt = attempts[position]!;
  const canCheck = definitionFor(question.type).isAnswered(question, attempt.answer);

  const advance = () => {
    if (showsScore) nextLesson.go();
    else if (attempt.grade) practice.next();
    else if (canCheck) practice.check();
  };

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.repeat || !isVisible || usesEnter(event)) return;
    const isAnswerField = (event.target as HTMLElement).closest?.("[data-question]") !== null;
    if (isTyping(event) && !isAnswerField) return;
    event.preventDefault();
    if (isAnswerField && focusNextEmptyField(event.target as HTMLElement)) return;
    advance();
  });
  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <section className="flex h-full min-h-0 flex-col" aria-label="Practice">
      <QuestionDots practice={practice} />
      {showsScore ? (
        <ScoreCard practice={practice} isNew={isNewlyFinished} nextLesson={nextLesson} />
      ) : (
        <>
          <QuestionView
            key={`${position}:${attempt.seed}`}
            number={position + 1}
            total={questions.length}
            question={question}
            attempt={attempt}
            isVisible={isVisible}
            onAnswer={practice.setAnswer}
          />
          {attempt.grade && <Result question={question} grade={attempt.grade} />}
          <div className="flex items-center gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
            {attempt.grade ? (
              <NextButton
                label={isAllAnswered ? "See your score" : "Next question"}
                onPress={practice.next}
              />
            ) : (
              <>
                <Button
                  size="lg"
                  className="h-11 px-7 text-base max-lg:order-last max-lg:flex-1"
                  disabled={!canCheck}
                  onClick={practice.check}
                >
                  Check
                </Button>
                {question.hint && (
                  <Button
                    size="lg"
                    variant="outline"
                    className="h-11 px-5 text-base"
                    disabled={attempt.showsHint}
                    onClick={practice.showHint}
                  >
                    <Lightbulb /> Hint
                  </Button>
                )}
              </>
            )}
          </div>
        </>
      )}
      <p className="sr-only" role="status">
        {!showsScore && attempt.grade && spokenResult(question, attempt.grade)}
      </p>
    </section>
  );
}

/** The parts of a choice question are its options, and counting those would only confuse. */
function spokenResult({ type }: Question, { correct, parts }: Grade): string {
  if (correct) return "Correct.";
  const right = parts.filter(Boolean).length;
  return parts.length > 1 && type !== "choice"
    ? `Not quite. ${right} of ${parts.length} parts are right.`
    : "Not quite.";
}

/** Moves to the next empty text field of the question, so Enter fills in blanks one by one. */
function focusNextEmptyField(field: HTMLElement): boolean {
  const fields = field.closest("[data-question]")!.querySelectorAll<HTMLInputElement>("input");
  const empty = [...fields].find((input) => input.type === "text" && input.value.trim() === "");
  if (!empty || empty === field) return false;
  empty.focus();
  return true;
}

function QuestionDots({ practice }: { practice: Practice }) {
  const { attempts, position, showsScore, goTo } = practice;
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 border-b px-4 sm:px-6">
      <span className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
        {showsScore ? "Your score" : `Question ${position + 1} of ${attempts.length}`}
      </span>
      <ol className="flex flex-wrap items-center justify-end">
        {attempts.map(({ grade }, i) => {
          const isCurrent = i === position && !showsScore;
          const state = grade ? (grade.correct ? "right" : "missed") : "not answered";
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Question ${i + 1}, ${state}`}
                aria-current={isCurrent ? "step" : undefined}
                className="group grid h-10 min-w-5 place-items-center rounded-md px-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span
                  className={cn(
                    "block h-2 rounded-full transition-all duration-200",
                    isCurrent ? "w-5" : "w-2 group-hover:scale-125",
                    !grade && (isCurrent ? "bg-foreground" : "bg-input"),
                    grade?.correct && "bg-success",
                    grade && !grade.correct && "border-2 border-destructive",
                  )}
                />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function QuestionView({
  number,
  total,
  question,
  attempt: { answer, seed, grade, showsHint, obstacle },
  isVisible,
  onAnswer,
}: {
  number: number;
  total: number;
  question: Question;
  attempt: Attempt;
  isVisible: boolean;
  onAnswer(answer: unknown): void;
}) {
  const QuestionComponent = questionComponents[question.type];
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A keyboard user lands on the new question. Phones would open their keyboard, so they do not.
    if (number === 1 && document.activeElement === document.body) return;
    const field = matchMedia("(pointer: fine)").matches
      ? root.current?.querySelector<HTMLInputElement>("input[type=text], input:not([type])")
      : undefined;
    (field ?? root.current)?.focus({ preventScroll: true });
  }, [number]);

  return (
    <div
      ref={root}
      data-question
      tabIndex={-1}
      role="group"
      aria-label={`Question ${number} of ${total}`}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain outline-none"
    >
      <div className="mx-auto max-w-[44rem] px-4 py-6 text-[1.0625rem] sm:px-6 sm:py-8">
        {question.prompt && (
          <Markdown source={question.prompt} className="mb-5 text-xl leading-normal font-medium" />
        )}
        <ErrorBoundary
          fallback={
            <p className="text-muted-foreground">
              This question could not be shown. Pick another one above.
            </p>
          }
        >
          <QuestionComponent
            question={question}
            answer={answer}
            onAnswer={onAnswer}
            seed={seed}
            grade={grade}
            isVisible={isVisible}
          />
        </ErrorBoundary>
        <p role="status" className="mt-4 text-base text-warning empty:hidden">
          {obstacle}
        </p>
        {showsHint && question.hint && !grade && (
          <div className="mt-6 flex gap-3 rounded-lg border bg-card p-4 animate-in fade-in-0 slide-in-from-bottom-1">
            <Lightbulb className="mt-1 size-5 shrink-0 text-warning" aria-label="Hint" />
            <Markdown source={question.hint} className="min-w-0 flex-1" />
          </div>
        )}
      </div>
    </div>
  );
}

/** The verdict and the explanation, right above the button that continues. */
function Result({ question, grade: { correct } }: { question: Question; grade: Grade }) {
  const Icon = correct ? Check : X;
  return (
    <div
      className={cn(
        "max-h-[45%] shrink-0 overflow-y-auto overscroll-contain border-t px-4 py-4 duration-200 animate-in fade-in-0 slide-in-from-bottom-3 sm:px-6",
        correct ? "bg-success/10" : "bg-destructive/10",
      )}
    >
      <div className="mx-auto max-w-[44rem]">
        <h2
          className={cn(
            "flex items-center gap-2 text-lg font-semibold",
            correct ? "text-success" : "text-destructive",
          )}
        >
          <Icon className="size-5" strokeWidth={2.75} aria-hidden />{" "}
          {correct ? "Correct" : "Not quite"}
        </h2>
        {question.explanation && (
          <Markdown source={question.explanation} className="mt-1.5 text-[1.0625rem]" />
        )}
      </div>
    </div>
  );
}

/** Takes the focus when it appears, so Enter or a tap in the same place continues. */
function NextButton({ label, onPress }: { label: string; onPress(): void }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), []);
  return (
    <Button
      ref={button}
      size="lg"
      className="h-11 px-6 text-base max-lg:flex-1"
      onKeyDown={(event) => event.repeat && event.preventDefault()}
      onClick={onPress}
    >
      {label} <ArrowRight className="rtl:rotate-180" />
    </Button>
  );
}
