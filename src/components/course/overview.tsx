"use client";

import { CourseGate } from "@/components/course/course-gate";
import { LinkButton } from "@/components/link-button";
import { ProgressBar } from "@/components/progress-bar";
import { SiteHeader } from "@/components/site-header";
import { count } from "@/core/count";
import { completionOf, lessonsOf, resumeLesson, type Course } from "@/core/course";
import { useProgress } from "@/storage/use-progress";
import { Cover } from "./cover";
import { LessonList } from "./lesson-list";
import { lessonLink } from "./links";
import { ManageMenu } from "./manage-menu";

export function Overview() {
  return <CourseGate parameter="id">{(course) => <Content course={course} />}</CourseGate>;
}

function Content({ course }: { course: Course }) {
  const progress = useProgress(course.id);
  const lessons = lessonsOf(course);
  const completion = completionOf(lessons, progress.completed);
  const lesson = resumeLesson(course, progress);
  const minutes = lessons.reduce((total, entry) => total + (entry.minutes ?? 0), 0);
  const facts = [
    course.author && `By ${course.author}`,
    course.version && `Version ${course.version}`,
    minutes > 0 &&
      `About ${minutes < 90 ? count(minutes, "minute") : count(Math.round(minutes / 60), "hour")}`,
  ].filter(Boolean);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-6xl gap-x-14 gap-y-10 px-4 pt-6 pb-16 sm:px-6 sm:pt-10 lg:grid-cols-[22rem_1fr]">
        <div className="lg:sticky lg:top-10 lg:self-start">
          <Cover course={course} className="rounded-xl" />
          <h1
            className="mt-6 text-3xl leading-tight font-semibold tracking-tight text-balance"
            dir={course.direction}
            lang={course.language}
          >
            {course.title}
          </h1>
          <p
            className="mt-3 text-lg leading-relaxed text-muted-foreground text-pretty"
            dir={course.direction}
            lang={course.language}
          >
            {course.description}
          </p>
          {facts.length > 0 && (
            <p className="mt-3 text-sm text-muted-foreground">{facts.join(" · ")}</p>
          )}
          <div className="mt-6 flex items-center gap-3">
            <ProgressBar completion={completion} className="flex-1" />
            <span className="text-sm text-muted-foreground tabular-nums">
              {completion.percent}%
            </span>
          </div>
          <div className="mt-5 flex gap-2">
            {lesson && (
              <LinkButton
                href={lessonLink(course.id, lesson.id)}
                size="lg"
                className="h-11 flex-1 text-base"
              >
                {completion.done === completion.total
                  ? "Open again"
                  : progress.last
                    ? "Continue"
                    : "Start learning"}
              </LinkButton>
            )}
            <ManageMenu course={course} />
          </div>
        </div>
        <LessonList course={course} progress={progress} current={progress.last} />
      </main>
    </>
  );
}
