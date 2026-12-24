import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import { strToU8, zipSync } from "fflate";

const FIXTURE = "tests/fixtures/every-feature";

/** The test course as a zip. Pass files to add or replace, or null to leave one out. */
export function courseZip(changes: Record<string, string | null> = {}) {
  const files: Record<string, Uint8Array> = {};
  for (const entry of readdirSync(FIXTURE, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    files[path.slice(FIXTURE.length + 1).replaceAll("\\", "/")] = readFileSync(path);
  }
  for (const [path, text] of Object.entries(changes)) {
    if (text === null) delete files[path];
    else files[path] = strToU8(text);
  }
  return { name: "course.zip", mimeType: "application/zip", buffer: Buffer.from(zipSync(files)) };
}

/** Gives a zip to the app through its file picker. */
export async function addCourse(page: Page, zip = courseZip()) {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("banner").getByRole("button", { name: "Add a course" }).click();
  await (await chooser).setFiles(zip);
}

export async function importCourse(page: Page, zip = courseZip()) {
  await page.goto("/");
  await addCourse(page, zip);
  await expect(page).toHaveURL(/\/course\?id=every-feature/);
}

export const openLesson = (page: Page, lesson: string) =>
  page.goto(`/learn?course=every-feature&lesson=${lesson}`);

export const savedProgress = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("progress:every-feature") ?? "null"));

export const questionPane = (page: Page) => page.getByRole("group", { name: /^Question \d+ of/ });
export const checkButton = (page: Page) => page.getByRole("button", { name: "Check", exact: true });
export const continueButton = (page: Page) =>
  page.getByRole("button", { name: /^(Next question|See your score)$/ });

/** The answers to the nine questions of `content/questions`, by mouse or touch. */
export function answers(page: Page): { right(): Promise<void>; wrong(): Promise<void> }[] {
  const question = questionPane(page);
  const option = (text: string) => question.locator("label", { hasText: text });
  const press = (name: string | RegExp) =>
    question.getByRole("button", { name, exact: typeof name === "string" }).click();
  const pick =
    (...options: string[]) =>
    async () => {
      for (const text of options) await option(text).click();
    };
  const type =
    (...values: string[]) =>
    async () => {
      for (const [i, value] of values.entries()) {
        await question.getByRole("textbox").nth(i).fill(value);
      }
    };
  const pressAll =
    (...names: (string | RegExp)[]) =>
    async () => {
      for (const name of names) await press(name);
    };
  return [
    { right: pick("10.0.0.5"), wrong: pick("8.8.8.8") },
    { right: pick("10.0.0.5", "192.168.1.20"), wrong: pick("10.0.0.5") },
    { right: type("eighty", "443", "22"), wrong: type("80", "8080", "22") },
    { right: pressAll("DNS", "DHCP"), wrong: pressAll("HTTP", "DHCP") },
    { right: type(" domain name  system "), wrong: type("Dynamic Name Server") },
    {
      right: pressAll(/^DNS/, /^Turns/, /^DHCP/, /^Hands/, /^HTTP/, /^Carries/),
      wrong: pressAll(/^DNS/, /^Encrypts/, /^DHCP/, /^Hands/, /^HTTP/, /^Carries/),
    },
    {
      right: () => sortItems(page, (button) => button.click()),
      wrong: async () => {
        await sortItems(page, (button) => button.click());
        await question
          .getByRole("button", { name: /^Move down/ })
          .first()
          .click();
      },
    },
    { right: () => sortIntoGroups(page), wrong: () => sortIntoGroups(page, "Public") },
    {
      right: pressAll("2", "to the power of", "6"),
      wrong: pressAll("2", "to the power of", "8"),
    },
  ];
}

const ORDER = ["The browser asks", "DNS replies", "The browser connects", "The server sends"];

/** Moves each item up until the list is in the right order. */
export async function sortItems(page: Page, press: (button: Locator) => Promise<void>) {
  const items = questionPane(page).getByRole("listitem");
  for (const [target, text] of ORDER.entries()) {
    for (;;) {
      const texts = await items.allInnerTexts();
      const position = texts.findIndex((entry) => entry.includes(text));
      if (position === target) break;
      await press(items.nth(position).getByRole("button", { name: /^Move up/ }));
      await expect(items.nth(position - 1)).toContainText(text);
    }
  }
}

async function sortIntoGroups(page: Page, groupOfPrivate = "Private") {
  const question = questionPane(page);
  for (const [item, group] of [
    ["10.1.2.3", groupOfPrivate],
    ["192.168.0.1", "Private"],
    ["8.8.8.8", "Public"],
    ["1.1.1.1", "Public"],
  ]) {
    await question.getByRole("button", { name: item, exact: true }).click();
    await question.getByRole("button", { name: `Put "${item}" in ${group}` }).click();
  }
}
