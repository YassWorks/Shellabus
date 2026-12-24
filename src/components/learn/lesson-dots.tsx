"use client";

import { cn } from "cn";
import { Check } from "lucide-react";
import Link from "next/link";
import { lessonLink } from "@/components/course/links";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Chapter } from "@/core/course";

/** One dot per lesson of the chapter. Hovering or focusing a dot names its lesson. */
export function LessonDots({
  courseId,
  chapter,
  current,
  completed,
}: {
  courseId: string;
  chapter: Chapter;
  current: string;
  completed: Set<string>;
}) {
  return (
    <nav aria-label={`Lessons in ${chapter.title}`}>
      <ol className="flex items-center">
        {chapter.lessons.map((lesson, i) => {
          const isCurrent = lesson.id === current;
          const isDone = completed.has(lesson.id);
          return (
            <li key={lesson.id} className="flex items-center">
              {i > 0 && (
                <span
                  aria-hidden
                  className={cn(
                    "h-0.5 w-1.5 sm:w-3",
                    isDone && completed.has(chapter.lessons[i - 1]!.id)
                      ? "bg-success/60"
                      : "bg-input",
                  )}
                />
              )}
              <Tooltip>
                <TooltipTrigger
                  render={<Link href={lessonLink(courseId, lesson.id)} />}
                  aria-label={`Lesson ${i + 1}: ${lesson.title}${isDone ? ", completed" : ""}`}
                  aria-current={isCurrent ? "page" : undefined}
                  className="group grid h-11 w-6 place-items-center rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span
                    className={cn(
                      "grid size-4 place-items-center rounded-full border-2 transition-transform duration-150 group-hover:scale-125",
                      isDone
                        ? "border-success bg-success text-background"
                        : "border-muted-foreground/50",
                      isCurrent &&
                        "scale-110 border-foreground ring-3 ring-foreground/25 group-hover:scale-125",
                      isCurrent && !isDone && "bg-foreground",
                    )}
                  >
                    {isDone && <Check className="size-2.5" strokeWidth={4} aria-hidden />}
                  </span>
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  className="flex-col items-start gap-0 bg-popover text-sm text-popover-foreground ring-1 ring-input *:last:hidden"
                >
                  <span className="text-muted-foreground">
                    Lesson {i + 1}
                    {isDone && ", completed"}
                  </span>
                  <span className="font-medium">{lesson.title}</span>
                </TooltipContent>
              </Tooltip>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
