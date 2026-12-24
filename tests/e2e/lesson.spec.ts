import { expect, test, type Page } from "@playwright/test";
import {
  addCourse,
  answers,
  checkButton,
  continueButton,
  courseZip,
  importCourse,
  openLesson,
  savedProgress,
} from "./helpers";

const lessonPane = (page: Page) => page.getByRole("region", { name: "Lesson" });

test("a lesson with every feature renders without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  await importCourse(page);
  await openLesson(page, "content/markdown");
  const pane = lessonPane(page);
  await expect(pane.getByRole("button", { name: /packet|image/i }).first()).toBeVisible();
  await expect(pane.locator(".diagram svg")).toHaveCount(2);
  await expect(pane.locator(".katex").first()).toBeVisible();
  await expect(pane.locator("pre span[style*=color]").first()).toBeVisible();
  await expect(pane.getByText("localhost:port")).toBeVisible();
  await expect(pane.getByText("It costs $49 now and $50 later.")).toBeVisible();
  await expect(pane.getByText("::unknown[thing]")).toBeVisible();
  expect(errors).toEqual([]);
});

test("an SVG opened on its own cannot read the courses", async ({ page, context }) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><script>
    let result = "blocked";
    try { result = "read " + localStorage.length; } catch {}
    document.documentElement.setAttribute("data-result", result);
  </script></svg>`;
  await importCourse(page, courseZip({ "assets/packet.svg": svg }));
  await openLesson(page, "content/markdown");
  const url = await lessonPane(page).locator("img").first().getAttribute("src");
  const alone = await context.newPage();
  await alone.goto(url!);
  await expect(alone.locator("svg")).toHaveAttribute("data-result", "blocked");
});

test("an open lesson follows when its course is replaced", async ({ page, context }) => {
  await importCourse(page);
  await openLesson(page, "more/short");
  await page.locator("label", { hasText: "Yes" }).click();
  await expect(checkButton(page)).toBeEnabled();

  const other = await context.newPage();
  await other.goto("/");
  await addCourse(
    other,
    courseZip({
      "chapters/02-more/01-short/questions.yaml":
        "- type: text\n  prompt: What is new?\n  answers: [this]\n  explanation: It is.\n",
    }),
  );
  await other.getByRole("alertdialog").getByRole("button", { name: "Replace" }).click();
  await expect(page.getByText("What is new?")).toBeVisible();
  await expect(checkButton(page)).toBeDisabled();
});

test("embeds match the app when they ask for it, and work", async ({ page }) => {
  await importCourse(page);
  await openLesson(page, "content/markdown");
  const themed = page.frameLocator("iframe").first();
  await themed.getByRole("slider").fill("4");
  await expect(themed.locator("#size")).toHaveText("16");
  const background = (frame: typeof themed) =>
    frame.locator("html").evaluate(() => getComputedStyle(document.body).color);
  expect(await background(themed)).toBe("rgb(250, 250, 250)");
  const plain = page.frameLocator("iframe").nth(1);
  expect(await background(plain)).toBe("rgb(0, 0, 0)");
});

test("an embed cannot reach the network, the page or storage", async ({ page }) => {
  const attack = `<pre id="log"></pre><script>
    const log = (line) => (document.getElementById("log").textContent += line + "\\n");
    const attempt = (name, run) => { try { run(); log(name + " open"); } catch { log(name + " blocked"); } };
    attempt("page", () => parent.document.title);
    attempt("storage", () => localStorage.length);
    attempt("cookies", () => { if (!document.cookie.includes("secret")) throw new Error(); });
    attempt("eval", () => eval("1"));
    attempt("calls", () => new RTCPeerConnection());
    fetch("/icon.svg?leak").then(() => log("network open"), () => log("network blocked"));
    const image = new Image();
    image.onload = () => log("image open");
    image.onerror = () => log("image blocked");
    image.src = "/icon.svg?leak";
    parent.postMessage({ embedHeight: 999999 }, "*");
  </script>`;
  const escape = `<p>Leaving</p><script>location.href = "/icon.svg?leak";</script>`;
  const leaks: string[] = [];
  page.on("response", (response) => {
    if (response.url().includes("leak")) leaks.push(response.url());
  });
  await importCourse(
    page,
    courseZip({
      "assets/attack.html": attack,
      "assets/escape.html": escape,
      "chapters/02-more/01-short/lesson.md": [
        "---\ntitle: Attack\n---",
        '::html{src="assets/attack.html" title="Attack"}',
        '::html{src="assets/escape.html" title="Escape"}',
      ].join("\n\n"),
    }),
  );
  await page.evaluate(() => (document.cookie = "secret=1"));
  await openLesson(page, "more/short");
  const frame = page.locator("iframe").first();
  const log = frame.contentFrame().locator("#log");
  for (const name of ["page", "storage", "cookies", "eval", "calls", "network", "image"]) {
    await expect(log).toContainText(`${name} blocked`);
  }
  await expect(log).not.toContainText("open");
  expect(leaks).toEqual([]);
  expect(await frame.evaluate((element) => element.clientHeight)).toBeLessThanOrEqual(1600);
});

test("the pickers, the dots and the arrows move through the course", async ({ page }) => {
  await importCourse(page);
  await openLesson(page, "content/markdown");
  const dots = page.getByRole("navigation", { name: "Lessons in Content" });
  await dots.getByRole("link", { name: /^Lesson 2:/ }).hover();
  await expect(page.locator("[data-slot=tooltip-content]")).toContainText(
    "Lesson 2A lesson without questions",
  );
  await dots.getByRole("link", { name: /^Lesson 2:/ }).click();
  await expect(page).toHaveURL(/content\/reading/);

  await page.getByRole("combobox", { name: /^Lesson:/ }).click();
  await page.getByRole("option", { name: "Every question type" }).click();
  await expect(page).toHaveURL(/content\/questions/);

  await page.getByRole("combobox", { name: /^Chapter:/ }).click();
  await page.getByRole("option", { name: "More" }).click();
  await expect(page).toHaveURL(/more\/short/);

  await page.getByRole("button", { name: /^Next lesson/ }).click();
  await expect(page).toHaveURL(/more\/last/);
  await expect(page.getByRole("button", { name: "Next lesson" })).toBeDisabled();
  await page.goBack();
  await expect(page).toHaveURL(/more\/short/);
  await page.goForward();
  await expect(page).toHaveURL(/more\/last/);
});

test("an unknown lesson opens where the learner left off", async ({ page }) => {
  await importCourse(page);
  await openLesson(page, "more/short");
  await expect(page.getByText("Question 1 of 1")).toBeVisible();
  await openLesson(page, "content/gone");
  await expect(page).toHaveURL(/more\/short/);
});

test("a refresh resets the questions of the lesson and nothing else", async ({ page }) => {
  await importCourse(page);
  await openLesson(page, "content/questions");
  await answers(page)[0]!.right();
  await checkButton(page).click();
  await continueButton(page).click();
  await expect(page.getByText("Question 2 of 9")).toBeVisible();
  await page.getByRole("button", { name: "Question 1, right" }).click();
  await expect(page.getByText("Correct", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Question 1, not answered" })).toBeVisible();
  expect((await savedProgress(page)).completed).toEqual([]);
});

test("chapters and courses are celebrated once", async ({ page }) => {
  await importCourse(page);
  const answerYes = async () => {
    await page.locator("label", { hasText: "Yes" }).click();
    await checkButton(page).click();
    await continueButton(page).click();
  };
  await openLesson(page, "more/short");
  await answerYes();
  await expect(page.getByRole("heading", { name: "Lesson complete" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Next lesson", exact: true }).last().click();
  await answerYes();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Chapter complete");
  await expect(dialog).toContainText("2 lessons and 2 questions");
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/content\/markdown/);

  await page.evaluate(() =>
    localStorage.setItem(
      "progress:every-feature",
      JSON.stringify({
        v: 1,
        completed: ["content/markdown", "content/questions", "more/short", "more/last"],
      }),
    ),
  );
  await openLesson(page, "content/reading");
  await page.getByRole("button", { name: "Complete and continue" }).click();
  await expect(dialog).toContainText("You finished the course");
  await expect(dialog).toContainText("5");
  await dialog.getByRole("button", { name: "Stay on this lesson" }).click();
  await page.getByRole("button", { name: "Complete and continue" }).click();
  await expect(page).toHaveURL(/content\/questions/);
  await expect(dialog).toHaveCount(0);
});

test("no confetti for learners who prefer less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await importCourse(page);
  await page.evaluate(() =>
    localStorage.setItem(
      "progress:every-feature",
      JSON.stringify({ v: 1, completed: ["content/markdown", "content/questions"] }),
    ),
  );
  await openLesson(page, "content/reading");
  await page.getByRole("button", { name: "Complete and continue" }).click();
  await expect(page.getByRole("dialog")).toContainText("Chapter complete");
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("shortcuts stay quiet while typing", async ({ page }) => {
  await importCourse(page);
  await openLesson(page, "content/questions");
  await page.getByRole("button", { name: "Question 5," }).click();
  await page.keyboard.type("what? 1");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("textbox")).toHaveValue("what? 1");
  await page.getByRole("button", { name: "Question 1," }).click();
  await page.keyboard.press("?");
  await expect(page.getByRole("dialog")).toContainText("Keyboard shortcuts");
});

test("the divider can be moved and stays where it was put", async ({ page }) => {
  await importCourse(page);
  await openLesson(page, "content/questions");
  const divider = page.getByRole("separator");
  const before = (await divider.boundingBox())!;
  await page.mouse.move(before.x, before.y + 200);
  await page.mouse.down();
  await page.mouse.move(before.x - 150, before.y + 200, { steps: 5 });
  await page.mouse.up();
  const moved = (await divider.boundingBox())!.x;
  expect(moved).toBeLessThan(before.x - 100);
  await page.reload();
  await expect.poll(async () => (await divider.boundingBox())?.x).toBeCloseTo(moved, -1);
});
