"use client";

import { Download, FileUp } from "lucide-react";
import Link from "next/link";
import { Cover } from "@/components/course/cover";
import { courseLink, lessonLink } from "@/components/course/links";
import { useImport } from "@/components/import/import-provider";
import { LinkButton } from "@/components/link-button";
import { ProgressBar } from "@/components/progress-bar";
import { Button, buttonVariants } from "@/components/ui/button";
import { SKILL_URL } from "@/config";
import { completionOf, lessonsOf, resumeLesson, type Course } from "@/core/course";
import { useLibrary } from "@/storage/courses";
import { useProgress } from "@/storage/use-progress";

export function Library() {
  const { status, courses } = useLibrary();
  if (status === "loading") return <LoadingCards />;
  return (
    <>
      {status === "blocked" && (
        <p role="alert" className="mb-8 rounded-lg border border-warning/40 bg-warning/10 p-4">
          This browser blocks storage for this site, so courses cannot be kept. Allow site data, or
          leave private browsing, and reload.
        </p>
      )}
      {courses.length > 0 ? <Courses courses={courses} /> : <Welcome />}
      <MakeYourOwn />
    </>
  );
}

const GRID = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

function LoadingCards() {
  return (
    <div className={GRID} role="status" aria-label="Loading your courses">
      <div className="aspect-[4/3] animate-pulse rounded-xl bg-card" />
    </div>
  );
}

function Welcome() {
  const { chooseFile, importSample } = useImport();
  return (
    <section className="grid min-h-[min(28rem,60svh)] place-items-center rounded-2xl border-2 border-dashed border-input px-6 py-14 text-center">
      <div className="flex max-w-md flex-col items-center">
        <h1 className="text-3xl font-semibold tracking-tight text-balance">
          Drop a course here to start learning
        </h1>
        <p className="mt-3 text-lg text-muted-foreground text-pretty">
          A course is one zip file. It is read in your browser and never leaves it.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" className="h-11 px-5 text-base" onClick={importSample}>
            Try the sample course
          </Button>
          <Button size="lg" variant="outline" className="h-11 px-5 text-base" onClick={chooseFile}>
            <FileUp /> Choose a zip
          </Button>
        </div>
      </div>
    </section>
  );
}

function Courses({ courses }: { courses: Course[] }) {
  return (
    <section>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Your courses</h1>
      <ul className={GRID}>
        {courses.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
      </ul>
    </section>
  );
}

function CourseCard({ course }: { course: Course }) {
  const progress = useProgress(course.id);
  const completion = completionOf(lessonsOf(course), progress.completed);
  const lesson = resumeLesson(course, progress);
  const isFinished = completion.done === completion.total;
  const action = isFinished ? "Open again" : progress.last ? "Continue" : "Start";
  return (
    <li className="relative flex flex-col overflow-hidden rounded-xl border bg-card transition-colors has-[h2_a:hover]:border-input">
      <Cover course={course} />
      <div className="flex-1 p-5 pb-4" dir={course.direction} lang={course.language}>
        <h2 className="text-xl leading-snug font-semibold text-balance">
          {/* The link covers the whole card. The button below sits on top of it. */}
          <Link
            href={courseLink(course.id)}
            className="underline-offset-4 outline-none after:absolute after:inset-0 after:rounded-xl hover:underline focus-visible:after:inset-ring-3 focus-visible:after:inset-ring-ring/50"
          >
            {course.title}
          </Link>
        </h2>
        <p className="mt-1.5 line-clamp-2 text-base text-muted-foreground">{course.description}</p>
      </div>
      <div className="px-5 pb-5">
        <ProgressBar completion={completion} />
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground tabular-nums">
            {completion.done} of {completion.total} lessons
          </span>
          {lesson && (
            <LinkButton
              href={lessonLink(course.id, lesson.id)}
              variant={isFinished ? "outline" : "default"}
              size="lg"
              className="relative px-4"
              aria-label={`${action}: ${course.title}`}
            >
              {action}
            </LinkButton>
          )}
        </div>
      </div>
    </li>
  );
}

function MakeYourOwn() {
  return (
    <section className="mt-16 grid gap-x-12 gap-y-4 border-t pt-10 md:grid-cols-[1fr_2fr]">
      <h2 className="text-xl font-semibold tracking-tight">Make your own course</h2>
      <div>
        <p className="max-w-[65ch] text-lg leading-relaxed text-muted-foreground">
          Give the skill to an AI agent such as Claude Code, together with a book, a folder of notes
          or just a topic. It reads everything, plans the lessons, writes the questions, checks its
          own work and hands you a zip to drop here.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={SKILL_URL}
            download
            data-slot="button"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            <Download /> Download the skill
          </a>
          <LinkButton href="/format" variant="ghost" size="lg">
            Read the course format
          </LinkButton>
        </div>
      </div>
    </section>
  );
}
