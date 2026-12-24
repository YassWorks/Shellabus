"use client";

import { cn } from "cn";
import type { Course } from "@/core/course";
import { useImage } from "@/storage/assets";

/** The cover image, or the first letter of the title for courses without one. */
export function Cover({ course, className }: { course: Course; className?: string }) {
  const image = useImage(course, course.cover);
  return (
    <div className={cn("grid aspect-video place-items-center overflow-hidden bg-muted", className)}>
      {image.status === "ready" ? (
        <img src={image.value} alt="" className="size-full object-cover" />
      ) : (
        !course.cover && (
          <span aria-hidden className="text-7xl font-semibold text-muted-foreground/50">
            {[...course.title][0]}
          </span>
        )
      )}
    </div>
  );
}
