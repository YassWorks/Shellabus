/**
 * Progress lives in localStorage, one key per course, because its writes finish before the tab
 * can close. Nothing here imports React, so every rule can be tested on its own.
 */
export interface Progress {
  v: 1;
  /** Lesson IDs, including lessons that no longer exist, in case they come back. */
  completed: string[];
  /** The lesson the learner opened last. */
  last?: string;
}

export interface ProgressChange {
  completed?: string[];
  last?: string;
}

export const EMPTY_PROGRESS: Progress = { v: 1, completed: [] };

export const progressKey = (courseId: string) => `progress:${courseId}`;
export const backupKey = (courseId: string) => `progress-backup:${courseId}`;

function parse(raw: string): (Progress & { course?: unknown }) | undefined {
  let data: Partial<Progress> | null;
  try {
    data = JSON.parse(raw) as Partial<Progress> | null;
  } catch {
    return undefined;
  }
  const isValid =
    data?.v === 1 &&
    Array.isArray(data.completed) &&
    data.completed.every((id) => typeof id === "string") &&
    (data.last === undefined || typeof data.last === "string");
  return isValid ? (data as Progress) : undefined;
}

export function merge(current: Progress, { completed = [], last }: ProgressChange): Progress {
  return {
    v: 1,
    completed: [...new Set([...current.completed, ...completed])],
    last: last ?? current.last,
  };
}

/** Reads progress. Corrupt data is moved to a backup key and reported through `onCorrupt`. */
export function readProgress(storage: Storage, courseId: string, onCorrupt?: () => void): Progress {
  const raw = storage.getItem(progressKey(courseId));
  if (raw === null) return EMPTY_PROGRESS;
  const progress = parse(raw);
  if (progress) return progress;
  storage.setItem(backupKey(courseId), raw);
  storage.removeItem(progressKey(courseId));
  onCorrupt?.();
  return EMPTY_PROGRESS;
}

/** Adds to what is stored right now, so a second tab never loses its lessons. */
export function writeProgress(
  storage: Storage,
  courseId: string,
  change: ProgressChange,
): Progress {
  const next = merge(readProgress(storage, courseId), change);
  storage.setItem(progressKey(courseId), JSON.stringify(next));
  return next;
}

export function removeProgress(storage: Storage, courseId: string) {
  storage.removeItem(progressKey(courseId));
  storage.removeItem(backupKey(courseId));
}

export function exportProgress(courseId: string, progress: Progress): string {
  return `${JSON.stringify({ course: courseId, ...progress }, null, 2)}\n`;
}

export type ProgressImport = { change: ProgressChange } | { error: string };

export function parseProgressFile(text: string, courseId: string): ProgressImport {
  const data = parse(text);
  if (!data || typeof data.course !== "string") return { error: "This is not a progress file." };
  if (data.course !== courseId) {
    return { error: `This progress belongs to another course (${data.course}).` };
  }
  return { change: { completed: data.completed, last: data.last } };
}
