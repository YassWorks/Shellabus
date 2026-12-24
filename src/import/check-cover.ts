import type { Asset } from "@/storage/database";
import { urlOf } from "@/storage/assets";

const LIMIT_MS = 3000;

/**
 * Draws a cover once before its course is saved. A small SVG can hold enough shapes to freeze the
 * page, and once saved it would do so on the home page, in front of every other course.
 */
export async function isQuickToDraw(cover: Asset): Promise<boolean> {
  const start = performance.now();
  try {
    const url = await urlOf(cover);
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    // Browsers put drawing off until someone looks at the result.
    context.getImageData(0, 0, 1, 1);
    URL.revokeObjectURL(url);
  } catch {
    // A broken picture draws nothing, which is quick.
  }
  return performance.now() - start < LIMIT_MS;
}
