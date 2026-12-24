"use client";

import { useEffect, useState } from "react";
import type { Course } from "@/core/course";
import { assetPath, extensionOf, IMAGE_TYPES } from "@/core/validate/assets";
import { readAsset, type Asset } from "./database";

/** URLs of images, kept until their course changes. */
const urls = new Map<string, Promise<string>>();
const keyOf = (courseId: string, path: string) => `${courseId}\n${path}`;

/**
 * An object URL belongs to this site, so a script in an SVG opened in its own tab could read every
 * course. In a `data:` URL it is cut off from the site.
 */
export async function urlOf({ path, bytes }: Asset): Promise<string> {
  const type = IMAGE_TYPES[extensionOf(path)];
  if (!type) throw new Error(`Not an image: ${path}`);
  const blob = new Blob([bytes], { type });
  if (type !== IMAGE_TYPES.svg) return URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error!);
    reader.readAsDataURL(blob);
  });
}

function imageUrl(courseId: string, path: string): Promise<string> {
  const key = keyOf(courseId, path);
  let url = urls.get(key);
  if (!url) {
    url = readAsset(courseId, path).then((asset) => {
      if (!asset) throw new Error(`No image at ${path}`);
      return urlOf(asset);
    });
    urls.set(key, url);
    url.catch(() => urls.delete(key));
  }
  return url;
}

export function forgetAssets(courseId: string) {
  for (const [key, url] of urls) {
    if (!key.startsWith(keyOf(courseId, ""))) continue;
    urls.delete(key);
    void url.then(URL.revokeObjectURL, () => {});
  }
}

async function assetText(courseId: string, path: string): Promise<string> {
  const asset = await readAsset(courseId, path);
  if (!asset) throw new Error(`No file at ${path}`);
  return new TextDecoder().decode(asset.bytes);
}

export type Loaded =
  { status: "loading" } | { status: "missing" } | { status: "ready"; value: string };

/** Loads again when `course` is a new object, which is what a replaced course arrives as. */
function useAsset(
  load: (courseId: string, path: string) => Promise<string>,
  course: Pick<Course, "id">,
  source: string | undefined,
): Loaded {
  const [result, setResult] = useState<{ key: string; loaded: Loaded }>();
  const path = source && assetPath(source);
  const key = keyOf(course.id, path ?? "");
  useEffect(() => {
    if (!path) return;
    let current = true;
    load(course.id, path).then(
      (value) => current && setResult({ key, loaded: { status: "ready", value } }),
      () => current && setResult({ key, loaded: { status: "missing" } }),
    );
    return () => {
      current = false;
    };
  }, [load, course, path, key]);
  if (!path) return { status: "missing" };
  return result?.key === key ? result.loaded : { status: "loading" };
}

/** The URL of an image in a course. */
export const useImage = (course: Pick<Course, "id">, path: string | undefined) =>
  useAsset(imageUrl, course, path);

/** The text of an HTML file in a course. */
export const useHtmlFile = (course: Pick<Course, "id">, path: string | undefined) =>
  useAsset(assetText, course, path);
