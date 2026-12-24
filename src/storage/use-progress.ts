"use client";

import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import {
  EMPTY_PROGRESS,
  merge,
  readProgress,
  removeProgress,
  writeProgress,
  type Progress,
  type ProgressChange,
} from "./progress";

const listeners = new Set<() => void>();
const cache = new Map<string, Progress>();

let isWatching = false;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!isWatching) {
    isWatching = true;
    // `storage` only fires in the other tabs, which is where the cached copy has gone stale.
    // It stays on, because a copy also goes stale while no component shows progress.
    window.addEventListener("storage", () => {
      cache.clear();
      emit();
    });
  }
  return () => void listeners.delete(listener);
}

function emit() {
  for (const listener of listeners) listener();
}

const reportFailure = () =>
  toast.error("Your progress could not be saved.", {
    id: "progress-failure",
    description:
      "Browser storage is full or blocked. You can go on, but this progress is gone when you close the tab.",
  });

/** Runs outside rendering, because progress may be read while a component renders. */
const reportCorruption = () =>
  setTimeout(() =>
    toast.warning("The saved progress for this course was damaged.", {
      description: "A backup copy was kept in this browser, and the course starts fresh.",
    }),
  );

export function getProgress(courseId: string): Progress {
  const cached = cache.get(courseId);
  if (cached) return cached;
  let progress = EMPTY_PROGRESS;
  try {
    progress = readProgress(localStorage, courseId, reportCorruption);
  } catch {
    // Storage is blocked. Progress stays in the cache until the tab closes.
  }
  cache.set(courseId, progress);
  return progress;
}

/** Records lessons or the last position. Falls back to memory when storage is unavailable. */
export function addProgress(courseId: string, change: ProgressChange) {
  try {
    cache.set(courseId, writeProgress(localStorage, courseId, change));
  } catch {
    cache.set(courseId, merge(getProgress(courseId), change));
    reportFailure();
  }
  emit();
}

export function resetProgress(courseId: string) {
  try {
    removeProgress(localStorage, courseId);
  } catch {
    reportFailure();
  }
  cache.delete(courseId);
  emit();
}

export function useProgress(courseId: string): Progress {
  return useSyncExternalStore(
    subscribe,
    () => getProgress(courseId),
    () => EMPTY_PROGRESS,
  );
}
