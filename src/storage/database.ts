import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Course } from "@/core/course";

export interface Asset {
  courseId: string;
  path: string;
  bytes: Uint8Array<ArrayBuffer>;
}

interface Schema extends DBSchema {
  courses: { key: string; value: Course };
  assets: { key: [courseId: string, path: string]; value: Asset };
}

const VERSION = 1;
let connection: Promise<IDBPDatabase<Schema>> | undefined;

function connect() {
  connection ??= openDB<Schema>("courses", VERSION, {
    upgrade(database) {
      database.createObjectStore("courses", { keyPath: "id" });
      database.createObjectStore("assets", { keyPath: ["courseId", "path"] });
    },
    blocking() {
      // Another tab wants to upgrade. Let go, and reconnect on the next call.
      void connection?.then((database) => database.close());
      connection = undefined;
    },
    terminated() {
      connection = undefined;
    },
  });
  connection.catch(() => (connection = undefined));
  return connection;
}

const assetsOf = (courseId: string) => IDBKeyRange.bound([courseId], [courseId, []]);

export async function readCourses(): Promise<Course[]> {
  return (await connect()).getAll("courses");
}

export async function readAsset(courseId: string, path: string): Promise<Asset | undefined> {
  return (await connect()).get("assets", [courseId, path]);
}

/** Replaces the course and its assets in one transaction, so a failure changes nothing. */
export async function writeCourse(course: Course, assets: Asset[]) {
  const transaction = (await connect()).transaction(["courses", "assets"], "readwrite");
  const assetStore = transaction.objectStore("assets");
  await Promise.all([
    transaction.objectStore("courses").put(course),
    assetStore.delete(assetsOf(course.id)),
    ...assets.map((asset) => assetStore.put(asset)),
    transaction.done,
  ]);
}

export async function removeCourse(courseId: string) {
  const transaction = (await connect()).transaction(["courses", "assets"], "readwrite");
  await Promise.all([
    transaction.objectStore("courses").delete(courseId),
    transaction.objectStore("assets").delete(assetsOf(courseId)),
    transaction.done,
  ]);
}
