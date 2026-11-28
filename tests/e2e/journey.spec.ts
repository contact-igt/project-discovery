import { expect, test, type Page } from "@playwright/test";

async function onboard(page: Page, name: string) {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Discover Your Potential. Build Your Future.");
  await page.getByRole("link", { name: "Discover My Career" }).click();
  await page.getByLabel("Demo student name").fill(name);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("checkbox", { name: "Mathematics", exact: true }).check();
  await page.getByRole("checkbox", { name: "Computer Science", exact: true }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("checkbox", { name: /not sure what career/ }).check();
  await page.getByRole("button", { name: "Start assessment" }).click();
  await expect(page).toHaveURL(/\/assessment\//);
}

/** A technology-leaning student who has never coded, in the order questions appear. */
const ANSWERS = ["A", "C", "A", "A", "A", "C", "A", "C", "D", "B", "D", "D", "A", "C", "D", "C"];

async function answer(page: Page, from: number, to: number) {
  for (let i = from; i < to; i += 1) {
    await expect(page.getByText(`Question ${i + 1} of ${ANSWERS.length}`)).toBeVisible();
    await page.locator(`label:has(input[value="${ANSWERS[i]}"])`).click();
    await page.getByRole("button", { name: i === ANSWERS.length - 1 ? "Review" : "Next" }).click();
  }
}

const noSidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test("complete student journey", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));

  await onboard(page, "Arun Demo");
  await answer(page, 0, 5);
  await expect(page.getByText(/Draft saved/)).toBeVisible();

  // Resume: the saved draft returns after a reload.
  await page.reload();
  await expect(page.getByText(`Question 6 of ${ANSWERS.length}`)).toBeVisible();
  expect(await noSidewaysScroll(page)).toBe(true);
  await answer(page, 5, ANSWERS.length);

  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page).toHaveURL(/\/results\//);
  const sessionId = page.url().split("/results/")[1]!.split("#")[0]!;
  await expect(page.getByRole("heading", { name: /Arun Demo.s results/ })).toBeVisible();
  const cards = page.getByTestId("recommendation");
  await expect(cards).toHaveCount(5);
  await expect(page.getByRole("heading", { name: "Software Engineer" })).toBeVisible();
  await expect(page.getByText("Insufficiently assessed").first()).toBeVisible();
  expect(await noSidewaysScroll(page)).toBe(true);

  const software = cards.filter({ hasText: "Software Engineer" });
  await software.getByRole("link", { name: "Explore Career" }).click();
  await expect(page.getByRole("heading", { name: "How this matches you" })).toBeVisible();
  await expect(page.getByText("Just starting out")).toBeVisible();
  expect(await noSidewaysScroll(page)).toBe(true);

  await page.getByRole("link", { name: "Generate My Roadmap" }).click();
  await expect(page.getByRole("heading", { name: "Software Engineer roadmap" })).toBeVisible();
  const milestone = page.getByRole("checkbox", { name: "Complete one beginner activity" });
  const saved = page.waitForResponse((r) => r.url().includes("/progress") && r.ok());
  await milestone.check();
  await saved;
  await page.reload();
  await expect(milestone).toBeChecked();
  await expect(page.getByText(/^1 of \d+ milestones complete$/)).toBeVisible();
  expect(await noSidewaysScroll(page)).toBe(true);

  // Another career without retaking the assessment.
  await page.getByLabel(/Explore another career/).selectOption("doctor");
  await expect(page.getByRole("heading", { name: "Doctor roadmap" })).toBeVisible();

  await page.goto(`/report/${sessionId}?career=software-engineer`);
  await expect(page.getByRole("heading", { name: "Roadmap: Software Engineer" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Important limitations" })).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: /Print or save/ })).toBeHidden();
  await expect(page.getByRole("banner")).toBeHidden();
  await expect(page.getByRole("heading", { name: "Aptitude results" })).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  page.once("dialog", (dialog) => dialog.accept());
  await page.goto(`/results/${sessionId}`);
  await page.getByRole("button", { name: "Retake" }).click();
  await expect(page.getByText(`Question 1 of ${ANSWERS.length}`)).toBeVisible();

  expect(consoleErrors).toEqual([]);
});

test("another browser cannot open a student's pages", async ({ page, browser }) => {
  await onboard(page, "Private Demo");
  const sessionId = page.url().split("/assessment/")[1]!;
  const stranger = await browser.newContext();
  const other = await stranger.newPage();
  for (const path of [`/assessment/${sessionId}`, `/results/${sessionId}`, `/report/${sessionId}`, `/roadmap/${sessionId}/doctor`]) {
    await other.goto(`http://localhost:${new URL(page.url()).port}${path}`);
    await expect(other.getByRole("heading", { name: "You can't open this page" })).toBeVisible();
  }
  expect((await other.request.get(`/api/assessment/${sessionId}`)).status()).toBe(401);
  await stranger.close();
});

test("skipping every question gives no invented results", async ({ page }) => {
  await onboard(page, "Skip Demo");
  for (let i = 0; i < ANSWERS.length; i += 1) {
    await expect(page.getByText(`Question ${i + 1} of ${ANSWERS.length}`)).toBeVisible();
    await page.getByRole("button", { name: /Skip/ }).click();
  }
  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page.getByText(/enough evidence to recommend careers/)).toBeVisible();
  await expect(page.getByTestId("recommendation")).toHaveCount(0);
});

test("a failed submission can be retried safely", async ({ page }) => {
  await onboard(page, "Retry Demo");
  await answer(page, 0, ANSWERS.length);
  let failed = false;
  await page.route("**/answers", async (route) => {
    if (!failed && route.request().postData()?.includes('"submit"')) {
      failed = true;
      await route.abort();
    } else await route.continue();
  });
  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Could not reach the server" })).toBeVisible();
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page).toHaveURL(/\/results\//);
});
