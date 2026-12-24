"use client";

import { Download, Ellipsis, RotateCcw, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Course } from "@/core/course";
import { deleteCourse } from "@/storage/courses";
import { exportProgress, parseProgressFile } from "@/storage/progress";
import { addProgress, getProgress, resetProgress } from "@/storage/use-progress";

export function ManageMenu({ course }: { course: Course }) {
  const router = useRouter();
  const picker = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<"reset" | "delete">();
  const [withProgress, setWithProgress] = useState(false);

  const importProgress = async (file: File) => {
    const result = parseProgressFile(await file.text(), course.id);
    if ("error" in result) {
      toast.error("Nothing was imported.", { description: result.error });
      return;
    }
    addProgress(course.id, result.change);
    toast.success("Progress imported", {
      description: "It was added to what you had already completed.",
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="outline" aria-label="Manage this course" className="size-11" />}
        >
          <Ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onClick={() => download(course.id)}>
            <Download /> Export progress
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => picker.current?.click()}>
            <Upload /> Import progress
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setDialog("reset")}>
            <RotateCcw /> Reset progress
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setDialog("delete")}>
            <Trash2 /> Delete course
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <input
        ref={picker}
        type="file"
        accept=".json,application/json"
        aria-label="Progress file"
        className="hidden"
        onChange={({ target }) => {
          const file = target.files?.[0];
          target.value = "";
          if (file) void importProgress(file);
        }}
      />

      <AlertDialog
        open={dialog !== undefined}
        onOpenChange={(open) => !open && setDialog(undefined)}
      >
        {dialog === "reset" && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset your progress?</AlertDialogTitle>
              <AlertDialogDescription className="text-base">
                Every lesson of &ldquo;{course.title}&rdquo; becomes unfinished again. This cannot
                be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  resetProgress(course.id);
                  setDialog(undefined);
                  toast.success("Progress reset");
                }}
              >
                Reset progress
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
        {dialog === "delete" && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this course?</AlertDialogTitle>
              <AlertDialogDescription className="text-base">
                &ldquo;{course.title}&rdquo; is removed from this browser. You need the zip to add
                it again.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
              <Checkbox checked={withProgress} onCheckedChange={setWithProgress} />
              Delete my progress too
            </label>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={async () => {
                  setDialog(undefined);
                  try {
                    await deleteCourse(course.id);
                  } catch {
                    toast.error("The course could not be deleted. Reload the page and try again.");
                    return;
                  }
                  if (withProgress) resetProgress(course.id);
                  toast.success(`Deleted "${course.title}"`, {
                    description: withProgress ? undefined : "Your progress was kept.",
                  });
                  router.push("/");
                }}
              >
                Delete course
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </>
  );
}

function download(courseId: string) {
  const file = new Blob([exportProgress(courseId, getProgress(courseId))], {
    type: "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = `${courseId}-progress.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}
