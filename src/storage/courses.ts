"use client";

import { useSyncExternalStore } from "react";
import type { Course } from "@/core/course";
import { forgetAssets } from "./assets";
import { readCourses, removeCourse, writeCourse, type Asset } from "./database";

export interface Library {
  /** `blocked` means the browser refuses to store anything. */
  status: "loading" | "ready" | "blocked";
  courses: Course[];
}

const LOADING: Library = { status: "loading", courses: [] };
let library = LOADING;
const listeners = new Set<() => void>();
let channel: BroadcastChannel | undefined;

async function refresh() {
  try {
    library = { status: "ready", courses: await readCourses() };
  } catch {
    library = { status: "blocked", courses: [] };
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!channel) {
    channel = new BroadcastChannel("courses");
    channel.onmessage = ({ data }) => {
      forgetAssets(String(data));
      void refresh();
    };
    void refresh();
  }
  return () => void listeners.delete(listener);
}

async function changed(courseId: string) {
  forgetAssets(courseId);
  await refresh();
  channel?.postMessage(courseId);
}

export async function saveCourse(course: Course, assets: Asset[]) {
  await writeCourse(course, assets);
  await changed(course.id);
}

export async function deleteCourse(courseId: string) {
  await removeCourse(courseId);
  await changed(courseId);
}

export function useLibrary(): Library {
  return useSyncExternalStore(
    subscribe,
    () => library,
    () => LOADING,
  );
}
