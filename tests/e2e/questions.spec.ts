import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  addCourse,
  answers,
  checkButton,
  continueButton,
  courseZip,
  importCourse,
  openLesson,
  questionPane,
  savedProgress,
  sortItems,
} from "./helpers";

test.beforeEach(async ({ page }) => {
  await importCourse(page);
  await openLesson(page, "content/questions");
});

const result = (page: Page) => page.getByRole("region", { name: "Practice" }).getByRole("status");

test("every question type answered right", async ({ page }) => {
  for (const { right } of answers(page)) {
    await expect(checkButton(page)).toBeDisabled();
    await right();
    await checkButton(page).click();
    await expect(result(page).filter({ hasText: /^Correct\.$/ })).toBeAttached();
    await continueButton(page).click();
  }
  await expect(page.getByText("You got 9 of 9 right.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry missed questions" })).toHaveCount(0);
  expect((await savedProgress(page)).completed).toEqual(["content/questions"]);
});

test("every question type answered wrong, then the missed ones again", async ({ page }) => {
  for (const { wrong } of answers(page)) {
    await wrong();
    await checkButton(page).click();
    await expect(result(page).filter({ hasText: /^Not quite\./ })).toBeAttached();
    await continueButton(page).click();
  }
  await expect(page.getByText("You got 0 of 9 right. 9 are worth another look.")).toBeVisible();
  await page.getByRole("button", { name: "Retry missed questions" }).click();
  await expect(page.getByText("Question 1 of 9")).toBeVisible();
  await expect(checkButton(page)).toBeDisabled();
  expect((await savedProgress(page)).completed).toEqual(["content/questions"]);
});

test("a wrong answer shows the right one and the explanation", async ({ page }) => {
  await answers(page)[0]!.wrong();
  await checkButton(page).click();
  const question = questionPane(page);
  await expect(question.locator("label", { hasText: "10.0.0.5" })).toContainText("Correct answer");
  await expect(question.locator("label", { hasText: "8.8.8.8" })).toContainText("Your answer");
  await expect(question.getByText("It belongs to Google's DNS service.")).toBeVisible();
  await expect(page.getByText("is reserved for private networks")).toBeVisible();
  await expect(question.getByRole("radio").first()).toBeDisabled();
});

/** Presses Tab until the element has the focus. */
async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 60; i++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Tab never reached ${target}`);
}

test("every question type with the keyboard alone", async ({ page }) => {
  const question = questionPane(page);
  const pressPart = async (name: string | RegExp) => {
    await tabTo(
      page,
      question.getByRole("button", { name, exact: typeof name === "string" }).first(),
    );
    await page.keyboard.press("Space");
  };
  const pressOption = async (text: string) => {
    const labels = await question.locator("label").allInnerTexts();
    await page.keyboard.press(String(labels.findIndex((label) => label.includes(text)) + 1));
  };
  const checkWithButton = async () => {
    await tabTo(page, checkButton(page));
    await page.keyboard.press("Enter");
  };
  const continueWithEnter = async () => {
    await expect(result(page).filter({ hasText: /^Correct\.$/ })).toBeAttached();
    await expect(continueButton(page)).toBeFocused();
    await page.keyboard.press("Enter");
  };

  await question.waitFor();
  await pressOption("10.0.0.5");
  await page.keyboard.press("Enter");
  await continueWithEnter();

  await pressOption("10.0.0.5");
  await pressOption("192.168.1.20");
  await page.keyboard.press("Enter");
  await continueWithEnter();

  for (const value of ["80", "443", "22"]) {
    await page.keyboard.type(value);
    await page.keyboard.press("Enter");
  }
  await continueWithEnter();

  await pressPart("DNS");
  await pressPart("DHCP");
  await checkWithButton();
  await continueWithEnter();

  await page.keyboard.type("Domain Name System");
  await page.keyboard.press("Enter");
  await continueWithEnter();

  for (const name of [/^DNS/, /^Turns/, /^DHCP/, /^Hands/, /^HTTP/, /^Carries/]) {
    await pressPart(name);
  }
  await checkWithButton();
  await continueWithEnter();

  await sortItems(page, async (button) => {
    await tabTo(page, button);
    await page.keyboard.press("Space");
  });
  await checkWithButton();
  await continueWithEnter();

  for (const [item, group] of [
    ["10.1.2.3", "Private"],
    ["192.168.0.1", "Private"],
    ["8.8.8.8", "Public"],
    ["1.1.1.1", "Public"],
  ]) {
    await pressPart(item!);
    await pressPart(`Put "${item}" in ${group}`);
  }
  await checkWithButton();
  await continueWithEnter();

  await page.keyboard.type("2^6");
  await page.keyboard.press("Enter");
  await continueWithEnter();
  await expect(page.getByText("You got 9 of 9 right.")).toBeVisible();
});

test("dragging works for match, order and categorize", async ({ page }) => {
  const question = questionPane(page);
  const goTo = (n: number) => page.getByRole("button", { name: `Question ${n},` }).click();
  const drag = async (from: Locator, to: Locator) => {
    const [start, end] = [(await from.boundingBox())!, (await to.boundingBox())!];
    await page.mouse.move(start.x + 20, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(end.x + 24, end.y + end.height / 2, { steps: 12 });
    await page.mouse.up();
  };

  await goTo(6);
  for (const [left, right] of [
    ["DNS", "Turns names into addresses"],
    ["DHCP", "Hands out addresses"],
    ["HTTP", "Carries web pages"],
  ]) {
    await drag(
      question.getByRole("button", { name: new RegExp(`^${left}`) }),
      question.getByRole("button", { name: new RegExp(`^${right}`) }),
    );
  }
  await checkButton(page).click();
  await expect(result(page).filter({ hasText: /^Correct\.$/ })).toBeAttached();

  await goTo(7);
  const items = question.getByRole("listitem");
  const [first, second] = await items.allInnerTexts();
  await drag(items.nth(0), items.nth(1));
  await expect(items.nth(0)).toHaveText(second!);
  await expect(items.nth(1)).toHaveText(first!);

  await goTo(8);
  const item = question.getByRole("button", { name: "10.1.2.3", exact: true });
  await drag(item, question.getByText("Private", { exact: true }));
  await expect(question.getByText("Every item is placed")).toHaveCount(0);
  await item.click();
  await expect(question.getByRole("button", { name: 'Put "10.1.2.3" in Public' })).toBeVisible();
  await expect(question.getByRole("button", { name: 'Put "10.1.2.3" in Private' })).toHaveCount(0);
});

test("a blank in code keeps its text and the cursor when the colors arrive", async ({ page }) => {
  await questionPane(page).waitFor();
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js", async (route) => {
    await released;
    await route.continue();
  });
  await page.getByRole("button", { name: "Question 3," }).click();
  const blank = questionPane(page).getByRole("textbox").nth(1);
  const colors = questionPane(page).locator("pre span[style*=color]");
  await blank.click();
  await page.keyboard.type("44");
  await expect(colors).toHaveCount(0);
  release();
  await expect(colors.first()).toBeVisible();
  await page.keyboard.type("3");
  await expect(blank).toBeFocused();
  await expect(blank).toHaveValue("443");
});

test("the calculator explains problems instead of grading them", async ({ page }) => {
  const question = questionPane(page);
  await page.getByRole("button", { name: "Question 9," }).click();
  await page.keyboard.type("5/0");
  await page.keyboard.press("Enter");
  await expect(question.getByText("Dividing by zero has no answer.")).toBeVisible();
  await expect(checkButton(page)).toBeVisible();
  await question.getByRole("button", { name: "Clear" }).click();
  await page.keyboard.type("sqrt(16)*4x");
  await expect(question.getByLabel("Calculator display")).toHaveText("√(16) × 4addresses");
  await question.getByRole("button", { name: "Show the result" }).click();
  await expect(question.getByText("= 16")).toBeVisible();
  await question.getByRole("button", { name: "Clear" }).click();
  await page.keyboard.type("6,4");
  await page.keyboard.press("Enter");
  await expect(question.getByText("large numbers without commas")).toBeVisible();
});

test("a picture in an option is chosen like any other option", async ({ page }) => {
  await page.goto("/");
  await addCourse(
    page,
    courseZip({
      "chapters/02-more/01-short/questions.yaml": [
        "- type: choice\n  prompt: Which one?\n  explanation: The first.\n  options:",
        '    - text: "![A packet](assets/packet.svg)"\n      correct: true\n    - text: None\n',
      ].join("\n"),
    }),
  );
  await page.getByRole("alertdialog").getByRole("button", { name: "Replace" }).click();
  await expect(page).toHaveURL(/\/course\?id=/);
  await openLesson(page, "more/short");
  await questionPane(page).getByRole("img", { name: "A packet" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await checkButton(page).click();
  await expect(result(page).filter({ hasText: /^Correct\.$/ })).toBeAttached();
});

test("a hint is offered before checking only", async ({ page }) => {
  await page.getByRole("button", { name: "Hint" }).click();
  await expect(questionPane(page).getByText("Private ranges start with 10.")).toBeVisible();
  await answers(page)[0]!.right();
  await checkButton(page).click();
  await expect(page.getByRole("button", { name: "Hint" })).toHaveCount(0);
});
