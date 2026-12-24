import { cn } from "cn";
import { Check } from "lucide-react";
import Link from "next/link";
import { completionOf, type Course, type Lesson } from "@/core/course";
import type { Progress } from "@/storage/progress";
import { lessonLink } from "./links";

/** Every chapter with its lessons. Used on the overview and in the phone menu. */
export function LessonList({
  course,
  progress,
  current,
  onNavigate,
}: {
  course: Course;
  progress: Progress;
  /** The lesson to mark as the current position. */
  current?: string;
  onNavigate?: () => void;
}) {
  const completed = new Set(progress.completed);
  return (
    <ol className="flex flex-col gap-8" dir={course.direction} lang={course.language}>
      {course.chapters.map((chapter, c) => {
        const { done, total } = completionOf(chapter.lessons, completed);
        return (
          <li key={chapter.id}>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-lg font-semibold text-balance">
                <span className="text-muted-foreground">{c + 1}.</span> {chapter.title}
              </h2>
              <span
                className="shrink-0 text-sm text-muted-foreground tabular-nums"
                aria-label={`${done} of ${total} complete`}
              >
                {done} / {total}
              </span>
            </div>
            {chapter.description && (
              <p className="mt-1 text-base text-muted-foreground">{chapter.description}</p>
            )}
            <ol className="mt-3">
              {chapter.lessons.map((lesson, l) => (
                <li key={lesson.id} className="border-t">
                  <LessonRow
                    lesson={lesson}
                    number={l + 1}
                    href={lessonLink(course.id, lesson.id)}
                    isDone={completed.has(lesson.id)}
                    isCurrent={lesson.id === current}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ol>
          </li>
        );
      })}
    </ol>
  );
}

function LessonRow({
  lesson,
  number,
  href,
  isDone,
  isCurrent,
  onNavigate,
}: {
  lesson: Lesson;
  number: number;
  href: string;
  isDone: boolean;
  isCurrent: boolean;
  onNavigate?: () => void;
}) {
  const details = [
    lesson.minutes && `${lesson.minutes} min`,
    lesson.questions.length > 0 &&
      `${lesson.questions.length} question${lesson.questions.length === 1 ? "" : "s"}`,
  ].filter(Boolean);
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={isCurrent ? "page" : undefined}
      className="group flex min-h-13 items-center gap-3 rounded-md py-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span
        className={cn(
          "grid size-6 shrink-0 place-items-center rounded-full border text-xs tabular-nums",
          isDone
            ? "border-transparent bg-success text-background"
            : "border-input text-muted-foreground",
          isCurrent && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
        )}
      >
        {isDone ? <Check className="size-3.5" strokeWidth={3} aria-label="Completed" /> : number}
      </span>
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
        <span className="text-base underline-offset-4 group-hover:underline">{lesson.title}</span>
        <span className="text-sm text-muted-foreground tabular-nums">{details.join(", ")}</span>
      </span>
    </Link>
  );
}
