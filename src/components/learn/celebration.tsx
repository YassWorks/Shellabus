"use client";

import { ArrowRight, Trophy } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { count } from "@/core/count";
import { lessonsOf, type Chapter, type Course } from "@/core/course";
import { throwConfetti } from "./confetti";

const questionsIn = ({ lessons }: Chapter) =>
  lessons.reduce((total, { questions }) => total + questions.length, 0);

export function ChapterCelebration({
  chapter,
  onContinue,
  onClose,
}: {
  chapter: Chapter;
  onContinue(): void;
  onClose(): void;
}) {
  useEffect(() => throwConfetti("chapter"), []);
  const questions = questionsIn(chapter);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="gap-6 p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl text-balance">Chapter complete</DialogTitle>
          <DialogDescription className="text-lg text-pretty">
            You finished &ldquo;{chapter.title}&rdquo;: {count(chapter.lessons.length, "lesson")}
            {questions > 0 && ` and ${count(questions, "question")}`}.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="-mx-6 -mb-6 px-6">
          <Button size="lg" variant="outline" className="h-11 text-base" onClick={onClose}>
            Stay here
          </Button>
          <Button size="lg" className="h-11 text-base" onClick={onContinue}>
            Continue <ArrowRight className="rtl:rotate-180" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CourseCelebration({
  course,
  onLeave,
  onClose,
}: {
  course: Course;
  onLeave(): void;
  onClose(): void;
}) {
  useEffect(() => throwConfetti("course"), []);
  const questions = course.chapters.reduce((total, chapter) => total + questionsIn(chapter), 0);
  const facts = [
    [course.chapters.length, "chapter"],
    [lessonsOf(course).length, "lesson"],
    [questions, "question"],
  ] as const;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex h-dvh w-screen max-w-none flex-col items-center justify-center gap-0 rounded-none bg-background p-6 text-center ring-0 sm:max-w-none"
      >
        <span className="lesson-tick relative grid size-24 place-items-center rounded-full bg-success text-background">
          <Trophy className="size-11" aria-hidden />
        </span>
        <DialogTitle className="mt-8 text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
          You finished the course
        </DialogTitle>
        <DialogDescription className="mt-3 max-w-lg text-xl text-pretty">
          {course.title}
        </DialogDescription>
        <dl className="mt-10 flex flex-wrap justify-center gap-x-12 gap-y-4">
          {facts
            .filter(([amount]) => amount > 0)
            .map(([amount, noun]) => (
              <div key={noun} className="flex flex-col-reverse">
                <dt className="text-base text-muted-foreground">
                  {noun}
                  {amount === 1 ? "" : "s"}
                </dt>
                <dd className="text-3xl font-semibold tabular-nums">{amount}</dd>
              </div>
            ))}
        </dl>
        <div className="mt-12 flex w-full max-w-xs flex-col gap-2">
          <Button size="lg" className="h-12 text-base" onClick={onLeave}>
            Back to the course
          </Button>
          <Button size="lg" variant="ghost" className="h-12 text-base" onClick={onClose}>
            Stay on this lesson
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
