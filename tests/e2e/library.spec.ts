import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { addCourse, courseZip, importCourse, openLesson, savedProgress } from "./helpers";

test("the sample course can be started, and progress survives a refresh", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the sample course" }).click();
  await expect(page).toHaveURL(/\/course\?id=/);
  await page.getByRole("link", { name: "Start learning" }).click();
  await expect(page).toHaveURL(/\/learn\?/);
  await page.reload();
  await expect(page.getByRole("navigation", { name: /^Lessons in/ })).toBeVisible();
});

test("a finished lesson stays finished after a refresh", async ({ page }) => {
  await importCourse(page);
  await openLesson(page, "content/reading");
  await page.getByRole("button", { name: "Complete and continue" }).click();
  await expect(page).toHaveURL(/lesson=content\/questions/);
  await page.reload();
  await expect(page.getByRole("link", { name: /^Lesson 2: .*, completed$/ })).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("1 of 5 lessons")).toBeVisible();
  await page.getByRole("link", { name: /^Continue/ }).click();
  await expect(page).toHaveURL(/lesson=content\/questions/);
});

test("courses and progress survive closing the browser", async ({
  playwright,
  browserName,
  launchOptions,
  baseURL,
}) => {
  const profile = mkdtempSync(join(tmpdir(), "browser-profile-"));
  const openBrowser = () =>
    playwright[browserName].launchPersistentContext(profile, { ...launchOptions, baseURL });
  try {
    const first = await openBrowser();
    const page = await first.newPage();
    await importCourse(page);
    await openLesson(page, "more/last");
    await expect(page.getByText("Question 1 of 1")).toBeVisible();
    await first.close();

    const second = await openBrowser();
    const later = await second.newPage();
    await later.goto("/");
    await later.getByRole("link", { name: /^Continue/ }).click();
    await expect(later).toHaveURL(/lesson=more\/last/);
    await expect(later.getByText("Question 1 of 1")).toBeVisible();
    await second.close();
  } finally {
    rmSync(profile, { recursive: true, force: true });
  }
});

test("a new version replaces the course and keeps the progress", async ({ page }) => {
  await importCourse(page);
  await openLesson(page, "content/reading");
  await page.getByRole("button", { name: "Complete and continue" }).click();
  await expect(page).toHaveURL(/content\/questions/);
  await page.goto("/");

  const yaml = readFileSync("tests/fixtures/every-feature/course.yaml", "utf8");
  const newer = courseZip({
    "course.yaml": yaml.replace("1.0.0", "2.0.0").replace(/title: .*/, "title: Newer course"),
  });
  await addCourse(page, newer);
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("version 1.0.0");
  await expect(dialog).toContainText("version 2.0.0");
  await dialog.getByRole("button", { name: "Keep what I have" }).click();
  await expect(page.getByRole("heading", { name: "Every feature" })).toBeVisible();

  await addCourse(page, newer);
  await dialog.getByRole("button", { name: "Replace" }).click();
  await expect(page.getByRole("heading", { name: "Newer course" })).toBeVisible();
  await expect(page.getByText("20%")).toBeVisible();
});

test("a broken course is explained and harms nothing", async ({ page }) => {
  await importCourse(page);
  await page.goto("/");
  await addCourse(
    page,
    courseZip({
      "chapters/02-more/01-short/questions.yaml":
        "- type: choice\n  prompt: Which?\n  options:\n    - text: One\n    - text: Two\n",
      "chapters/02-more/02-last/lesson.md": null,
    }),
  );
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("chapters/02-more/01-short/questions.yaml");
  await expect(dialog).toContainText("This choice question has no correct option.");
  await expect(dialog).toContainText("Add correct: true to at least one option.");
  await expect(dialog).toContainText("chapters/02-more/02-last");
  await expect(dialog.getByRole("button", { name: "Copy errors for your AI agent" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Every feature" })).toBeVisible();
  await openLesson(page, "more/last");
  await expect(page.getByText("Question 1 of 1")).toBeVisible();
});

test("a cover that takes too long to draw is refused before it is saved", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLImageElement.prototype.decode = () => new Promise((done) => setTimeout(done, 3100));
  });
  await page.goto("/");
  await addCourse(page);
  await expect(page.getByRole("dialog")).toContainText("This cover takes too long to draw");
  await page.reload();
  await expect(page.getByRole("button", { name: "Try the sample course" })).toBeVisible();
});

test("a download that hangs can be cancelled", async ({ page }) => {
  await page.route("**/sample-course.zip", () => {});
  await page.goto("/");
  await page.getByRole("button", { name: "Try the sample course" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("Checking the course")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("could not be downloaded")).toHaveCount(0);
});

test("a file that is no zip is refused", async ({ page }) => {
  await page.goto("/");
  await addCourse(page, {
    name: "notes.zip",
    mimeType: "application/zip",
    buffer: Buffer.from("hello"),
  });
  await expect(page.getByRole("dialog")).toContainText("This is not a zip file.");
});

test("a zip can be dropped anywhere on the page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Choose a zip" }).waitFor();
  const bytes = [...courseZip().buffer];
  await page.evaluate((data) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([new Uint8Array(data)], "course.zip"));
    const send = (type: string) =>
      document.body.dispatchEvent(
        new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: transfer }),
      );
    send("dragover");
    send("drop");
  }, bytes);
  await expect(page).toHaveURL(/\/course\?id=every-feature/);
});

test("two tabs stay in step", async ({ page, context }) => {
  await importCourse(page);
  const other = await context.newPage();
  await other.goto("/");
  await expect(other.getByText("0 of 5 lessons")).toBeVisible();
  await openLesson(page, "content/reading");
  await page.getByRole("button", { name: "Complete and continue" }).click();
  await expect(other.getByText("1 of 5 lessons")).toBeVisible();

  await openLesson(other, "content/markdown");
  await other.getByRole("button", { name: "Complete and continue" }).click();
  await expect(other).toHaveURL(/content\/reading/);
  expect((await savedProgress(page)).completed.sort()).toEqual([
    "content/markdown",
    "content/reading",
  ]);
});

test("progress can be exported, reset and imported again", async ({ page }) => {
  await importCourse(page);
  await openLesson(page, "content/reading");
  await page.getByRole("button", { name: "Complete and continue" }).click();
  await expect(page).toHaveURL(/content\/questions/);
  await page.goto("/course?id=every-feature");
  const menu = page.getByRole("button", { name: "Manage this course" });

  await menu.click();
  const download = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Export progress" }).click();
  const file = await (await download).path();

  await menu.click();
  await page.getByRole("menuitem", { name: "Reset progress" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: /Reset/ }).click();
  await expect(page.getByText("0%")).toBeVisible();

  await menu.click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("menuitem", { name: "Import progress" }).click();
  await (await chooser).setFiles(file);
  await expect(page.getByText("20%")).toBeVisible();
});

test("a course can be deleted, with or without its progress", async ({ page }) => {
  await importCourse(page);
  await openLesson(page, "content/reading");
  await page.getByRole("button", { name: "Complete and continue" }).click();
  await expect(page).toHaveURL(/content\/questions/);

  for (const withProgress of [false, true]) {
    await page.goto("/course?id=every-feature");
    await page.getByRole("button", { name: "Manage this course" }).click();
    await page.getByRole("menuitem", { name: "Delete course" }).click();
    const dialog = page.getByRole("alertdialog");
    if (withProgress) await dialog.getByRole("checkbox").click();
    await dialog.getByRole("button", { name: /Delete/ }).click();
    await expect(page.getByRole("button", { name: "Try the sample course" })).toBeVisible();
    expect(await savedProgress(page)).toEqual(withProgress ? null : expect.anything());
    if (!withProgress) await addCourse(page);
    if (!withProgress) await expect(page.getByText("20%")).toBeVisible();
  }
});

test("damaged progress is set aside, never a crash", async ({ page }) => {
  await importCourse(page);
  await page.evaluate(() => localStorage.setItem("progress:every-feature", "{oops"));
  await page.goto("/course?id=every-feature");
  await expect(page.getByText("0%")).toBeVisible();
  await expect(page.getByText(/progress/i).first()).toBeVisible();
  const backup = await page.evaluate(() => localStorage.getItem("progress-backup:every-feature"));
  expect(backup).toBe("{oops");
});

test("an unknown course leads back to the library", async ({ page }) => {
  await page.goto("/learn?course=nothing&lesson=a/b");
  await expect(page.getByRole("link", { name: /courses/i }).first()).toBeVisible();
});
