"use client";

import { cn } from "cn";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import type { Practice } from "./use-practice";

/** Shown after the last question. The tick pops in the first time a lesson is finished. */
export function ScoreCard({
  practice: { attempts, retryMissed },
  isNew,
  nextLesson,
}: {
  practice: Practice;
  isNew: boolean;
  nextLesson: { label: string; go(): void };
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const right = attempts.filter(({ grade }) => grade?.correct).length;
  const missed = attempts.length - right;
  return (
    <div className="grid min-h-0 flex-1 place-items-center overflow-y-auto px-6 py-10 text-center">
      <div className="flex max-w-sm flex-col items-center">
        <span
          className={cn(
            "relative grid size-20 place-items-center rounded-full bg-success text-background",
            isNew && "lesson-tick",
          )}
        >
          <Check className="size-10" strokeWidth={3} aria-hidden />
        </span>
        <h2 ref={heading} tabIndex={-1} className="mt-6 text-2xl font-semibold outline-none">
          Lesson complete
        </h2>
        <p className="mt-2 text-lg text-muted-foreground text-pretty">
          You got {right} of {attempts.length} right.
          {missed > 0 && ` ${missed === 1 ? "One is" : `${missed} are`} worth another look.`}
        </p>
        <div className="mt-8 flex w-full flex-col gap-2">
          <Button size="lg" className="h-12 text-base" onClick={nextLesson.go}>
            {nextLesson.label} <ArrowRight className="rtl:rotate-180" />
          </Button>
          {missed > 0 && (
            <Button size="lg" variant="outline" className="h-12 text-base" onClick={retryMissed}>
              <RotateCcw /> Retry missed questions
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
