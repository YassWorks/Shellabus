import type { Course } from "@/core/course";
import { loadCourse } from "@/core/parse/course";
import { readZip } from "@/core/parse/files";
import type { Problem } from "@/core/problem";
import type { Asset } from "@/storage/database";

export interface WorkerResult {
  course?: Course;
  assets: Asset[];
  problems: Problem[];
}

const scope = self as unknown as {
  onmessage: (event: MessageEvent<ArrayBuffer>) => void;
  postMessage(result: WorkerResult, transfer: Transferable[]): void;
};

scope.onmessage = ({ data }) => {
  // A rejected promise stays inside the worker. Only a thrown error reaches the page.
  read(data).catch((error) =>
    setTimeout(() => {
      throw error;
    }),
  );
};

async function read(data: ArrayBuffer) {
  const { files, problems: zipProblems } = readZip(new Uint8Array(data));
  const { course, problems } =
    zipProblems.length > 0 ? { problems: zipProblems } : await loadCourse(files);
  const assets: Asset[] = course
    ? [...files]
        .filter(([path]) => path.startsWith("assets/"))
        .map(([path, bytes]) => ({ courseId: course.id, path, bytes: bytes.slice() }))
    : [];
  scope.postMessage(
    { course, assets, problems },
    assets.map(({ bytes }) => bytes.buffer),
  );
}
