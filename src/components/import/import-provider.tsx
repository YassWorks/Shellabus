"use client";

import { FileDown, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { SAMPLE_COURSE_URL } from "@/config";
import { count } from "@/core/count";
import type { Course } from "@/core/course";
import type { Problem } from "@/core/problem";
import { assetPath } from "@/core/validate/assets";
import { isQuickToDraw } from "@/import/check-cover";
import { readCourseFile } from "@/import/read-course";
import type { WorkerResult } from "@/import/worker";
import { saveCourse } from "@/storage/courses";
import { readCourses } from "@/storage/database";
import { ProblemDialog } from "./problem-dialog";

interface ImportActions {
  /** Opens the file picker. */
  chooseFile(): void;
  importSample(): void;
  isReading: boolean;
}

const ImportContext = createContext<ImportActions | null>(null);

export function useImport(): ImportActions {
  const actions = use(ImportContext);
  if (!actions) throw new Error("useImport needs ImportProvider");
  return actions;
}

type ValidCourse = WorkerResult & { course: Course };

const UNREADABLE: Problem = {
  code: "unreadable",
  severity: "error",
  file: "",
  message: "This file could not be read.",
  fix: "Try again, or create the zip again.",
};

const SLOW_COVER: Problem = {
  code: "slow-cover",
  severity: "error",
  file: "",
  message: "This cover takes too long to draw, and it would slow down the home page.",
  fix: "Use a simpler image, or save it as a png or jpg.",
};

/** Lets every page add a course: by dropping a file anywhere, or through the actions above. */
export function ImportProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  /** Cancels the import that is running. */
  const [reading, setReading] = useState<AbortController>();
  const isReading = reading !== undefined;
  const [problems, setProblems] = useState<Problem[]>();
  const [replacement, setReplacement] = useState<{ result: ValidCourse; existing: Course }>();

  const save = useCallback(
    async ({ course, assets, problems: warnings }: ValidCourse, replaced: boolean) => {
      try {
        await saveCourse(course, assets);
      } catch {
        toast.error("The course could not be saved.", {
          description:
            "The browser is out of space or blocks storage. Your other courses are unchanged.",
        });
        return;
      }
      void navigator.storage?.persist?.();
      toast.success(replaced ? `Replaced "${course.title}"` : `Added "${course.title}"`, {
        description: replaced ? "Your progress is still here." : undefined,
        // Nothing else leads to the warnings, so the message waits for the reader.
        ...(warnings.length > 0 && { duration: Infinity, closeButton: true }),
        action:
          warnings.length > 0
            ? {
                label: `View ${count(warnings.length, "warning")}`,
                onClick: () => setProblems(warnings),
              }
            : undefined,
      });
      router.push(`/course?id=${course.id}`);
    },
    [router],
  );

  /** Imports the file that `open` gives. The learner can cancel until the course is read. */
  const run = useCallback(
    async (open: (signal: AbortSignal) => Promise<Blob | undefined>) => {
      const controller = new AbortController();
      const { signal } = controller;
      setReading(controller);
      try {
        const file = await open(signal);
        if (!file) return;
        const result = await readCourseFile(file, signal);
        const { course, assets } = result;
        if (!course) {
          setProblems(result.problems);
          return;
        }
        const cover = assets.find(({ path }) => course.cover && path === assetPath(course.cover));
        if (cover && !(await isQuickToDraw(cover))) {
          setProblems([{ ...SLOW_COVER, file: cover.path }]);
          return;
        }
        // When storage is blocked, saving says so.
        const courses = await readCourses().catch(() => []);
        const existing = courses.find(({ id }) => id === course.id);
        if (existing) setReplacement({ result: { ...result, course }, existing });
        else await save({ ...result, course }, false);
      } catch {
        if (!signal.aborted) setProblems([UNREADABLE]);
      } finally {
        setReading(undefined);
      }
    },
    [save],
  );

  const importFile = useCallback((file: Blob) => run(async () => file), [run]);

  const importSample = useCallback(
    () =>
      run(async (signal) => {
        try {
          const response = await fetch(SAMPLE_COURSE_URL, { signal });
          if (!response.ok) throw new Error(response.statusText);
          return await response.blob();
        } catch (error) {
          if (signal.aborted) throw error;
          toast.error("The sample course could not be downloaded.", {
            description: "Check your connection and try again.",
          });
        }
      }),
    [run],
  );

  const actions = useMemo<ImportActions>(
    () => ({ chooseFile: () => picker.current?.click(), importSample, isReading }),
    [importSample, isReading],
  );

  return (
    <ImportContext value={actions}>
      {children}
      <input
        ref={picker}
        type="file"
        accept=".zip,application/zip"
        aria-label="Course zip"
        className="hidden"
        onChange={({ target }) => {
          const file = target.files?.[0];
          target.value = "";
          if (file) void importFile(file);
        }}
      />
      <DropOverlay onDrop={importFile} />
      {isReading && (
        <div
          role="status"
          className="fixed inset-0 z-50 grid place-items-center bg-background/80 backdrop-blur-xs"
        >
          <div className="flex flex-col items-center gap-6">
            <p className="flex items-center gap-3 text-lg">
              <LoaderCircle className="size-5 animate-spin" /> Checking the course
            </p>
            <Button
              size="lg"
              variant="outline"
              className="h-11 px-6 text-base"
              onClick={() => reading.abort()}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
      {problems && <ProblemDialog problems={problems} onClose={() => setProblems(undefined)} />}
      <AlertDialog
        open={replacement !== undefined}
        onOpenChange={(open) => !open && setReplacement(undefined)}
      >
        {replacement && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Replace &ldquo;{replacement.existing.title}&rdquo;?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-base">
                You already have {versionOf(replacement.existing)} of this course. The file holds{" "}
                {replacement.result.course.title !== replacement.existing.title && (
                  <>&ldquo;{replacement.result.course.title}&rdquo;, </>
                )}
                {versionOf(replacement.result.course)}. Your progress stays.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep what I have</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  void save(replacement.result, true);
                  setReplacement(undefined);
                }}
              >
                Replace
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </ImportContext>
  );
}

const versionOf = ({ version }: Course) =>
  version ? `version ${version}` : "a copy without a version number";

/** Covers the page while a file is dragged over it. */
function DropOverlay({ onDrop }: { onDrop(file: File): void }) {
  const [isOver, setOver] = useState(false);

  useEffect(() => {
    const hasFile = (event: DragEvent) => event.dataTransfer?.types.includes("Files") ?? false;
    const over = (event: DragEvent) => {
      if (!hasFile(event)) return;
      event.preventDefault();
      setOver(true);
    };
    const leave = (event: DragEvent) => {
      if (event.relatedTarget === null) setOver(false);
    };
    const drop = (event: DragEvent) => {
      if (!hasFile(event)) return;
      event.preventDefault();
      setOver(false);
      const file = event.dataTransfer?.files[0];
      if (file) onDrop(file);
    };
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, [onDrop]);

  if (!isOver) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 bg-background/90 p-4 sm:p-8">
      <div className="grid size-full place-items-center rounded-2xl border-2 border-dashed border-foreground/50">
        <p className="flex items-center gap-3 text-xl font-medium">
          <FileDown className="size-6" /> Drop to add this course
        </p>
      </div>
    </div>
  );
}
