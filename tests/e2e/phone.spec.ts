import { expect, test } from "@playwright/test";
import { addCourse, answers, checkButton, continueButton, courseZip, openLesson } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose a zip" }).tap();
  await (await chooser).setFiles(courseZip());
  await expect(page).toHaveURL(/\/course\?id=every-feature/);
});

test("no page scrolls sideways", async ({ page }) => {
  for (const path of [
    "/",
    "/format",
    "/course?id=every-feature",
    "/learn?course=every-feature&lesson=content/markdown",
    "/learn?course=every-feature&lesson=content/questions",
  ]) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeAttached();
    const { content, screen } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      screen: window.innerWidth,
    }));
    expect(content, path).toBeLessThanOrEqual(screen);
  }
});

test("learn, practice and finish a lesson by touch", async ({ page }) => {
  await openLesson(page, "content/questions");
  await expect(page.getByRole("tab", { name: "Learn" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Practice, 9 questions" }).tap();
  for (const { right } of answers(page)) {
    await right();
    await checkButton(page).tap();
    await expect(page.getByText("Correct", { exact: true })).toBeVisible();
    await continueButton(page).tap();
  }
  await expect(page.getByText("You got 9 of 9 right.")).toBeVisible();
});

test("answers survive a look at the lesson", async ({ page }) => {
  await openLesson(page, "content/questions");
  await page.getByRole("tab", { name: /^Practice/ }).tap();
  await answers(page)[0]!.right();
  await page.getByRole("tab", { name: "Learn" }).tap();
  await expect(page.getByRole("region", { name: "Lesson" })).toBeVisible();
  await page.getByRole("tab", { name: /^Practice/ }).tap();
  await expect(checkButton(page)).toBeEnabled();
});

test("a wide picture grows past the screen when it is enlarged", async ({ page }) => {
  const wide = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"></svg>`;
  await page.goto("/");
  await addCourse(page, courseZip({ "assets/packet.svg": wide }));
  await page.getByRole("alertdialog").getByRole("button", { name: "Replace" }).tap();
  await expect(page).toHaveURL(/\/course\?id=/);
  await openLesson(page, "content/markdown");
  await page.getByRole("button", { name: /^Enlarge image/ }).tap();
  const picture = page.getByRole("dialog").getByRole("img");
  await expect(picture).toBeVisible();
  const { width } = (await picture.boundingBox())!;
  expect(width).toBeGreaterThan(page.viewportSize()!.width * 1.5);
});

test("the outline opens any lesson", async ({ page }) => {
  await openLesson(page, "content/markdown");
  await page.getByRole("button", { name: "Course outline" }).tap();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: /Last lesson/ })
    .tap();
  await expect(page).toHaveURL(/more\/last/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("controls are large enough for thumbs", async ({ page }) => {
  await openLesson(page, "content/questions");
  await page.getByRole("tab", { name: /^Practice/ }).tap();
  await expect(checkButton(page)).toBeVisible();
  for (const button of await page.locator("[data-slot=button]:visible").all()) {
    const { width, height } = (await button.boundingBox())!;
    expect(Math.min(width, height), await button.innerText()).toBeGreaterThanOrEqual(44);
  }
});
