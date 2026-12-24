import type { WorkerResult } from "./worker";

/** Parses and validates a course zip in a worker, so the page never freezes. */
export async function readCourseFile(file: Blob, signal: AbortSignal): Promise<WorkerResult> {
  const buffer = await file.arrayBuffer();
  signal.throwIfAborted();
  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  try {
    return await new Promise<WorkerResult>((resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason as Error));
      worker.onmessage = ({ data }: MessageEvent<WorkerResult>) => resolve(data);
      worker.onerror = (event) => reject(new Error(event.message));
      worker.postMessage(buffer, [buffer]);
    });
  } finally {
    worker.terminate();
  }
}
