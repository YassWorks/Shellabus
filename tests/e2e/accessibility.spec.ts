import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { answers, checkButton, continueButton, importCourse, openLesson } from "./helpers";

/** Embeds are content of the course and run in a sandbox the checker cannot enter. */
async function expectAccessible(page: Page) {
  await page.waitForFunction(() =>
    document.getAnimations().every(({ playState }) => playState !== "running"),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude("iframe")
    .analyze();
  expect(
    violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join("\n")}`),
  ).toEqual([]);
}

test("the empty library, the format page and the 404 page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Choose a zip" })).toBeVisible();
  await expectAccessible(page);
  await page.goto("/format");
  await expectAccessible(page);
  await page.goto("/nowhere");
  await expect(page.getByText("This page does not exist")).toBeVisible();
  await expectAccessible(page);
});

test("the library, a course and a lesson", async ({ page }) => {
  await importCourse(page);
  await expectAccessible(page);
  await page.getByRole("button", { name: "Manage this course" }).click();
  await expectAccessible(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Your courses" })).toBeVisible();
  await expectAccessible(page);
  await openLesson(page, "content/markdown");
  await expect(page.locator(".diagram svg")).toHaveCount(2);
  await expectAccessible(page);
});

test("every question before and after checking, and the score", async ({ page }) => {
  await importCourse(page);
  await openLesson(page, "content/questions");
  for (const { wrong } of answers(page)) {
    await expectAccessible(page);
    await wrong();
    await checkButton(page).click();
    await expectAccessible(page);
    await continueButton(page).click();
  }
  await expect(page.getByRole("heading", { name: "Lesson complete" })).toBeVisible();
  await expectAccessible(page);
});
