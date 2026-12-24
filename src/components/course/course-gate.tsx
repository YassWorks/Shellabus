"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { LinkButton } from "@/components/link-button";
import type { Course } from "@/core/course";
import { useLibrary } from "@/storage/courses";

interface Props {
  /** The query parameter that holds the course ID. */
  parameter: string;
  children: (course: Course) => ReactNode;
}

/** Finds the course named in the address, and explains what to do when it is not there. */
export function CourseGate(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Gate {...props} />
    </Suspense>
  );
}

function Gate({ parameter, children }: Props) {
  const id = useSearchParams().get(parameter);
  const { status, courses } = useLibrary();
  const course = courses.find((entry) => entry.id === id);
  if (course) return children(course);
  if (status === "loading") return <Loading />;
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="text-2xl font-semibold">This course is not in this browser</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Courses stay on the device where they were added. Add its zip here to open it.
        </p>
        <LinkButton href="/" size="lg" className="mt-6">
          Go to your courses
        </LinkButton>
      </div>
    </main>
  );
}

const Loading = () => <main role="status" aria-label="Loading the course" className="min-h-dvh" />;
