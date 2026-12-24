"use client";

import { ArrowRight } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useDefaultLayout } from "react-resizable-panels";
import { CourseContext, useCourse } from "@/components/content/course-context";
import { Markdown } from "@/components/content/markdown";
import { CourseGate } from "@/components/course/course-gate";
import { courseLink, lessonLink } from "@/components/course/links";
import { Button } from "@/components/ui/button";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { APP_NAME } from "@/config";
import {
  lessonsOf,
  milestoneFor,
  resumeLesson,
  type Course,
  type Lesson,
  type Milestone,
} from "@/core/course";
import { addProgress, getProgress, useProgress } from "@/storage/use-progress";
import { ChapterCelebration, CourseCelebration } from "./celebration";
import { PracticePane } from "./practice-pane";
import { TopBar } from "./top-bar";
import { useMediaQuery } from "./use-media-query";
import { usePractice } from "./use-practice";

export function LearnScreen() {
  return <CourseGate parameter="course">{(course) => <Learn course={course} />}</CourseGate>;
}

/** Finds the lesson in the address. Unknown lessons lead to where the learner left off. */
function Learn({ course }: { course: Course }) {
  const router = useRouter();
  const wanted = useSearchParams().get("lesson");
  const progress = useProgress(course.id);
  const lesson = lessonsOf(course).find(({ id }) => id === wanted);
  /** Answers belong to exact questions, so a replaced course with other questions starts over. */
  const visit = useMemo(() => lesson && JSON.stringify([lesson.id, lesson.questions]), [lesson]);

  useEffect(() => {
    if (lesson) {
      addProgress(course.id, { last: lesson.id });
      document.title = `${lesson.title} | ${APP_NAME}`;
      return;
    }
    const target = resumeLesson(course, getProgress(course.id));
    if (target) router.replace(lessonLink(course.id, target.id));
  }, [course, lesson, router]);

  if (!lesson) return null;
  return (
    <CourseContext value={course}>
      <div className="flex h-dvh flex-col overflow-hidden">
        <TopBar course={course} lesson={lesson} progress={progress} />
        <LessonView key={visit} course={course} lesson={lesson} />
      </div>
    </CourseContext>
  );
}

function LessonView({ course, lesson }: { course: Course; lesson: Lesson }) {
  const router = useRouter();
  const isWide = useMediaQuery("(min-width: 1024px)");
  const [milestone, setMilestone] = useState<Milestone>();

  const lessons = lessonsOf(course);
  const next = lessons[lessons.indexOf(lesson) + 1];
  const chapter = course.chapters.find((entry) => entry.lessons.includes(lesson))!;
  const isLastInChapter = chapter.lessons.at(-1) === lesson;
  const leave = () => router.push(next ? lessonLink(course.id, next.id) : courseLink(course.id));
  const nextLesson = {
    label: next ? (isLastInChapter ? "Next chapter" : "Next lesson") : "Back to the course",
    go: leave,
  };

  const complete = (): Milestone | undefined => {
    const reached = milestoneFor(course, getProgress(course.id).completed, lesson.id);
    if (reached) addProgress(course.id, { completed: [lesson.id] });
    return reached;
  };

  const practice = usePractice(lesson.questions, () => setMilestone(complete()));
  const hasQuestions = lesson.questions.length > 0;
  // The last explanation stays readable: the celebration waits for the score.
  const celebration = practice.showsScore || !hasQuestions ? milestone : undefined;
  const closeCelebration = () => setMilestone(undefined);

  const completeReading = () => {
    const reached = complete();
    if (reached === "chapter" || reached === "course") setMilestone(reached);
    else leave();
  };

  const continueCourse = () => {
    const open = resumeLesson(course, { completed: getProgress(course.id).completed });
    if (open) router.push(lessonLink(course.id, open.id));
  };

  const text = <LessonText lesson={lesson} />;
  const pane = (isVisible: boolean) => (
    <PracticePane
      practice={practice}
      isVisible={isVisible}
      isNewlyFinished={milestone !== undefined}
      nextLesson={nextLesson}
    />
  );

  return (
    <main className="min-h-0 flex-1">
      <h1 className="sr-only" lang={course.language} dir={course.direction}>
        {lesson.title}
      </h1>
      {!hasQuestions ? (
        <ScrollPane label="Lesson">
          {text}
          <div className="mt-12 border-t pt-6">
            <Button size="lg" className="h-12 px-6 text-base" onClick={completeReading}>
              Complete and continue <ArrowRight className="rtl:rotate-180" />
            </Button>
          </div>
        </ScrollPane>
      ) : isWide ? (
        <SplitPanes left={<ScrollPane label="Lesson">{text}</ScrollPane>} right={pane(true)} />
      ) : (
        <TabPanes
          text={text}
          answered={practice.attempts.filter(({ grade }) => grade).length}
          total={lesson.questions.length}
          pane={pane}
        />
      )}
      {celebration === "chapter" && (
        <ChapterCelebration
          chapter={chapter}
          onContinue={continueCourse}
          onClose={closeCelebration}
        />
      )}
      {celebration === "course" && (
        <CourseCelebration
          course={course}
          onLeave={() => router.push(courseLink(course.id))}
          onClose={closeCelebration}
        />
      )}
    </main>
  );
}

function LessonText({ lesson }: { lesson: Lesson }) {
  return (
    <article className="text-[1.0625rem] sm:text-lg">
      <Title>{lesson.title}</Title>
      <Markdown source={lesson.markdown} />
    </article>
  );
}

/** The page's heading is announced once, so this visible copy is hidden from screen readers. */
function Title({ children }: { children: ReactNode }) {
  const { language, direction } = useCourse();
  return (
    <p
      aria-hidden
      lang={language}
      dir={direction}
      className="mb-6 text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl"
    >
      {children}
    </p>
  );
}

function ScrollPane({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section
      aria-label={label}
      tabIndex={0}
      className="h-full overflow-y-auto overscroll-contain outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-ring/50"
    >
      <div className="mx-auto max-w-[46rem] px-4 pt-6 pb-16 sm:px-8 sm:pt-9">{children}</div>
    </section>
  );
}

function SplitPanes({ left, right }: { left: ReactNode; right: ReactNode }) {
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({ id: "lesson-panes" });
  return (
    <ResizablePanelGroup defaultLayout={defaultLayout} onLayoutChanged={onLayoutChanged}>
      <ResizablePanel id="lesson" defaultSize="52" minSize="30">
        {left}
      </ResizablePanel>
      <ResizableHandle withHandle aria-label="Resize the lesson and the questions" />
      <ResizablePanel id="practice" defaultSize="48" minSize="30">
        {right}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}

function TabPanes({
  text,
  answered,
  total,
  pane,
}: {
  text: ReactNode;
  answered: number;
  total: number;
  pane(isVisible: boolean): ReactNode;
}) {
  const [tab, setTab] = useState("learn");
  return (
    <Tabs value={tab} onValueChange={setTab} className="h-full gap-0">
      <div className="border-b px-3 py-2">
        <TabsList className="h-11! w-full">
          <TabsTrigger value="learn" className="text-base">
            Learn
          </TabsTrigger>
          <TabsTrigger value="practice" className="text-base">
            Practice
            <span className="text-muted-foreground tabular-nums">
              {answered}/{total}
            </span>
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="learn" keepMounted className="min-h-0 flex-1 data-hidden:hidden">
        <ScrollPane label="Lesson">
          {text}
          <Button
            size="lg"
            className="mt-10 h-12 w-full text-base"
            onClick={() => setTab("practice")}
          >
            Practice, {total} question{total === 1 ? "" : "s"}
            <ArrowRight className="rtl:rotate-180" />
          </Button>
        </ScrollPane>
      </TabsContent>
      <TabsContent value="practice" keepMounted className="min-h-0 flex-1 data-hidden:hidden">
        {pane(tab === "practice")}
      </TabsContent>
    </Tabs>
  );
}
