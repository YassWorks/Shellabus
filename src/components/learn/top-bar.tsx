"use client";

import { ArrowLeft, ArrowRight, Menu } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LessonList } from "@/components/course/lesson-list";
import { courseLink, lessonLink } from "@/components/course/links";
import { HelpDialog } from "@/components/help-dialog";
import { LinkButton } from "@/components/link-button";
import { Logo } from "@/components/logo";
import { ProgressBar } from "@/components/progress-bar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { APP_NAME } from "@/config";
import { completionOf, lessonsOf, type Course, type Lesson } from "@/core/course";
import type { Progress } from "@/storage/progress";
import { LessonDots } from "./lesson-dots";

/** More dots than this do not fit between the buttons of a phone. */
const MAX_PHONE_DOTS = 7;

export function TopBar({
  course,
  lesson,
  progress,
}: {
  course: Course;
  lesson: Lesson;
  progress: Progress;
}) {
  const router = useRouter();
  const lessons = lessonsOf(course);
  const index = lessons.indexOf(lesson);
  const chapterIndex = course.chapters.findIndex((entry) => entry.lessons.includes(lesson));
  const chapter = course.chapters[chapterIndex]!;
  const lessonIndex = chapter.lessons.indexOf(lesson);
  const completed = new Set(progress.completed);
  const completion = completionOf(lessons, completed);
  const open = ({ id }: Lesson) => router.push(lessonLink(course.id, id));

  const openChapter = (chosen: number) => {
    const { lessons: inside } = course.chapters[chosen]!;
    open(inside.find(({ id }) => !completed.has(id)) ?? inside[0]!);
  };

  return (
    <header className="shrink-0 border-b pt-[env(safe-area-inset-top)]">
      <div className="grid h-14 grid-cols-[auto_1fr_auto] items-center gap-2 px-2 lg:h-16 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-6 lg:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <OutlineSheet course={course} lesson={lesson} progress={progress} />
          <LinkButton
            href="/"
            variant="ghost"
            size="icon-lg"
            aria-label={`${APP_NAME}, all courses`}
            className="max-lg:hidden"
          >
            <Logo className="size-7" />
          </LinkButton>
          <div className="max-w-64 min-w-0 flex-1 max-lg:hidden">
            <Link
              href={courseLink(course.id)}
              dir={course.direction}
              lang={course.language}
              className="block truncate rounded-sm text-base font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {course.title}
            </Link>
            <ProgressBar completion={completion} className="mt-1" />
          </div>
        </div>

        <div className="flex justify-center">
          <div className={chapter.lessons.length > MAX_PHONE_DOTS ? "max-lg:hidden" : undefined}>
            <LessonDots
              courseId={course.id}
              chapter={chapter}
              current={lesson.id}
              completed={completed}
            />
          </div>
          {chapter.lessons.length > MAX_PHONE_DOTS && (
            <span className="text-base text-muted-foreground tabular-nums lg:hidden">
              Lesson {lessonIndex + 1} of {chapter.lessons.length}
            </span>
          )}
        </div>

        <div className="flex min-w-0 items-center justify-end gap-1 lg:gap-2">
          <Picker
            label="Chapter"
            prefix="Ch"
            course={course}
            titles={course.chapters.map(({ title }) => title)}
            current={chapterIndex}
            onPick={openChapter}
          />
          <Picker
            label="Lesson"
            prefix="L"
            course={course}
            titles={chapter.lessons.map(({ title }) => title)}
            current={lessonIndex}
            onPick={(chosen) => open(chapter.lessons[chosen]!)}
          />
          <Step
            label="Previous lesson"
            target={lessons[index - 1]}
            onPress={open}
            icon={ArrowLeft}
          />
          <Step label="Next lesson" target={lessons[index + 1]} onPress={open} icon={ArrowRight} />
          <HelpDialog className="max-lg:hidden" />
        </div>
      </div>
    </header>
  );
}

function Picker({
  label,
  prefix,
  course,
  titles,
  current,
  onPick,
}: {
  label: string;
  prefix: string;
  course: Course;
  titles: string[];
  current: number;
  onPick(index: number): void;
}) {
  return (
    <Select value={current} onValueChange={(value) => value !== null && onPick(value)}>
      <SelectTrigger
        aria-label={`${label}: ${titles[current]}`}
        className="w-44 min-w-0 shrink data-[size=default]:h-10 max-lg:hidden xl:w-52"
      >
        <span className="min-w-0 flex-1 truncate text-start text-[0.9375rem]">
          <span className="text-muted-foreground">
            {prefix} {current + 1}:
          </span>{" "}
          {titles[current]}
        </span>
      </SelectTrigger>
      <SelectContent
        alignItemWithTrigger={false}
        align="end"
        className="w-auto max-w-96"
        dir={course.direction}
        lang={course.language}
      >
        <SelectGroup>
          {titles.map((title, i) => (
            <SelectItem key={i} value={i} className="min-h-9 text-[0.9375rem]">
              <span className="w-5 shrink-0 text-muted-foreground tabular-nums">{i + 1}</span>
              {title}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function Step({
  label,
  target,
  onPress,
  icon: Icon,
}: {
  label: string;
  target?: Lesson;
  onPress(lesson: Lesson): void;
  icon: typeof ArrowLeft;
}) {
  return (
    <Button
      variant={Icon === ArrowRight ? "secondary" : "ghost"}
      size="icon-lg"
      className="shrink-0 rounded-full"
      aria-label={target ? `${label}: ${target.title}` : label}
      disabled={!target}
      onClick={() => target && onPress(target)}
    >
      <Icon className="rtl:rotate-180" />
    </Button>
  );
}

/** The course outline on phones, where the pickers do not fit. */
function OutlineSheet({
  course,
  lesson,
  progress,
}: {
  course: Course;
  lesson: Lesson;
  progress: Progress;
}) {
  const [isOpen, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button variant="ghost" size="icon-lg" aria-label="Course outline" />}
        className="lg:hidden"
      >
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-[min(24rem,calc(100vw-3rem))] max-w-none gap-0 sm:max-w-none"
      >
        <SheetHeader className="border-b pt-[max(1rem,env(safe-area-inset-top))] pe-14">
          <SheetTitle className="text-lg" dir={course.direction} lang={course.language}>
            {course.title}
          </SheetTitle>
          <SheetDescription className="sr-only">All chapters and lessons</SheetDescription>
          <ProgressBar
            completion={completionOf(lessonsOf(course), progress.completed)}
            className="mt-2"
          />
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          <LessonList course={course} progress={progress} current={lesson.id} onNavigate={close} />
        </div>
        <div className="flex items-center justify-between border-t p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <LinkButton href="/" variant="ghost" size="lg" onClick={close}>
            <Logo /> All courses
          </LinkButton>
          <HelpDialog />
        </div>
      </SheetContent>
    </Sheet>
  );
}
