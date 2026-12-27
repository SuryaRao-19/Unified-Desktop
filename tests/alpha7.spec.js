import { test, expect } from "@playwright/test";
const btn = (p, name) => p.getByRole("button", { name, exact: true });
const click = (p, name) => btn(p, name).click();
const field = (p, name) => p.getByLabel(name, { exact: true });
const state = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("unified-v2")));
test.beforeEach(async ({ page: p }) => {
  p.on("pageerror", (e) => {
    throw e;
  });
  await p.goto("/");
  await expect(p.locator("h1")).toHaveText("Dashboard");
});
test("custom art, compact layout and habit privacy persist", async ({
  page: p,
}) => {
  await expect(p.locator(".harbor")).toBeVisible();
  await click(p, "Customize");
  await click(p, "Lake");
  await field(p, "Show today’s habits").uncheck();
  await field(p, "Compact layout").check();
  await click(p, "Save dashboard");
  await p.reload();
  await expect(p.locator(".condensed .sunrise")).toBeVisible();
  await click(p, "Personalize workspace");
  await expect(field(p, "Show today’s habits")).not.toBeChecked();
  await click(p, "Quiet");
  await click(p, "Save dashboard");
  await expect(p.locator(".quietRings")).toBeVisible();
});
test("plan previews are unsaved, editable and reversible as a batch", async ({
  page: p,
}) => {
  await click(p, "Plan week");
  await field(p, "Plan from").fill("2032-03-10");
  await click(p, "Preview plan");
  await expect(p.locator(".weekTask")).toHaveCount(4);
  expect(await state(p)).toBeNull();
  await click(p, "Move Review the design brief");
  await field(p, "Proposed start").fill("08:00");
  await expect(btn(p, "Move block")).toBeDisabled();
  await field(p, "Proposed start").fill("09:00");
  await click(p, "Move block");
  await click(p, "Exclude Pick up groceries");
  await click(p, "Book 3 blocks");
  await expect(
    p.locator(".slot").filter({ hasText: "Review the design brief" }),
  ).toBeVisible();
  const booked = await state(p);
  expect(booked.events.filter((e) => e.taskId)).toHaveLength(3);
  await click(p, "Undo");
  expect((await state(p)).events.filter((e) => e.taskId)).toHaveLength(0);
  await click(p, "Week planner");
  await expect(p.locator(".weekTask")).toHaveCount(4);
});
test("strict deadlines leave tasks unplaced and preferences survive booking", async ({
  page: p,
}) => {
  await click(p, "Week planner");
  await field(p, "Plan from").fill("2032-04-06");
  await click(p, "Preferences");
  await field(p, "Allow blocks after the due date").uncheck();
  await field(p, "Break between blocks").selectOption("15");
  await click(p, "Apply preferences");
  await click(p, "Preview plan");
  await expect(btn(p, "Book 0 blocks")).toBeDisabled();
  await expect(p.locator(".unplaced")).toContainText("Review the design brief");
  await click(p, "Change selection");
  await click(p, "Preferences");
  await field(p, "Allow blocks after the due date").check();
  await click(p, "Apply preferences");
  await click(p, "Preview plan");
  await click(p, "Book 4 blocks");
  await p.reload();
  await click(p, "Week planner");
  await expect(p.locator(".planStrip")).toContainText("15 min breaks");
  await expect(p.locator(".weekTask")).toHaveCount(0);
});
test("habit check-ins sync between dashboard and tracker, then archive and restore", async ({
  page: p,
}) => {
  await click(p, "Habits");
  await click(p, "Drink water");
  await field(p, "Daily target").fill("2");
  await click(p, "Save habit");
  await click(p, "Increase Drink water");
  await expect(p.locator(".counter")).toContainText("1/2");
  await click(p, "Dashboard");
  await btn(p.locator(".habitStrip"), "Drink water 1/2").click();
  await p.reload();
  await click(p, "Habits");
  await expect(p.locator(".habitToday")).toContainText("1 of 1");
  await click(p, "Edit Drink water");
  await click(p, "Archive");
  await click(p, "Archived (1)");
  await click(p, "Restore Drink water");
  await expect(p.locator(".counter")).toContainText("2/2");
  await click(p, "Reset Drink water");
  await expect(p.locator(".counter")).toContainText("0/2");
});
test("past check-ins retain original goal after editing a habit", async ({
  page: p,
}) => {
  await click(p, "Habits");
  await click(p, "New habit");
  await field(p, "Habit name").fill("Practice");
  await field(p, "Start date").fill("2023-01-01");
  await click(p, "Save habit");
  await click(p, "Previous habit day");
  await click(p, "Complete Practice");
  await click(p, "Edit Practice");
  await field(p, "Daily target").fill("3");
  await click(p, "Save habit");
  await expect(btn(p, "Reset Practice")).toBeVisible();
  await click(p, "Today");
  await expect(p.locator(".counter")).toContainText("0/3");
  await click(p, "Dashboard");
  await click(p, "Customize");
  await field(p, "Show today’s habits").uncheck();
  await click(p, "Save dashboard");
  await expect(p.locator(".habitStrip")).toHaveCount(0);
});
async function addLimit(p, name, value) {
  await click(p, "Add limit");
  await field(p, "Budget category").fill(name);
  await field(p, "Limit in INR").fill(value);
  await click(p, "Save limit");
}
test("monthly category limits update from transactions and can be copied without overwriting", async ({
  page: p,
}) => {
  await click(p, "Quick transaction");
  await field(p, "Amount in INR").fill("850");
  await field(p, "Description").fill("Market");
  await field(p, "Category").fill("Groceries");
  await click(p, "Save transaction");
  await click(p, "Expenses");
  await click(p, "Category limits");
  await addLimit(p, "groceries", "1000");
  await expect(p.locator(".capItem")).toContainText("Near limit");
  await addLimit(p, "Rent", "5000");
  await click(p, "Close");
  await click(p, "Dashboard");
  await click(p, "1 limit to review");
  await expect(p.locator(".capItem")).toHaveCount(2);
  await click(p, "Close");
  await click(p, "Next month");
  await click(p, "Category limits");
  await addLimit(p, "Rent", "8000");
  await click(p, "Copy last month");
  await expect(p.locator(".capItem")).toHaveCount(2);
  await expect(p.locator(".allocationBanner")).toContainText("9,000.00");
  await click(p, "Close");
  await click(p, "Undo edit");
  await click(p, "Category limits");
  await expect(p.locator(".capItem")).toHaveCount(1);
});
test("duplicate categories and non-positive limits are rejected", async ({
  page: p,
}) => {
  await click(p, "Expenses");
  await click(p, "Category limits");
  await addLimit(p, "Health", "450");
  await addLimit(p, " HEALTH ", "300");
  await expect(p.getByRole("alert")).toContainText("already");
  await field(p, "Limit in INR").fill("-1");
  await click(p, "Save limit");
  await expect(p.getByRole("alert")).toContainText("positive");
});
async function diary(p) {
  await click(p, "Journal");
  await field(p, "Password").fill("sample only journal secret");
  await field(p, "Confirm password").fill("sample only journal secret");
  await click(p, "Create journal");
  await field(p, "Entry title").fill("Arboretum memory 782");
  await field(p, "Tags").fill("forest782, walk");
  await field(p, "Diary entry").fill("A walk before dawn");
  await field(p, "Mood").selectOption("Good");
  await expect(p.getByRole("status")).toContainText("Saved");
  await click(p, "Private insights");
}
test("journal insights filter and open entries without leaking into storage", async ({
  page: p,
}) => {
  await diary(p);
  await expect(p.locator(".journalTotals")).toContainText("4Words");
  const bar = p
    .locator(".moodBars button")
    .filter({ hasText: "Good" })
    .locator("i i");
  expect(await bar.evaluate((el) => el.clientWidth)).toBeGreaterThan(50);
  await p.locator(".reflectionTags button").first().click();
  await expect(p.locator(".reflectionResults")).toContainText(
    "Arboretum memory 782",
  );
  await click(p, "Only favorite entries");
  await expect(p.locator(".reflectionResults")).toContainText(
    "No entries match",
  );
  await click(p, "Reset filters");
  await p.locator(".reflectionResults button").first().click();
  await expect(field(p, "Diary entry")).toHaveValue("A walk before dawn");
  await click(p, "Private insights");
  await click(p, "Lock now");
  await expect(p.locator(".reflections")).toHaveCount(0);
  await expect(field(p, "Password")).toBeVisible();
  const disk = await p.evaluate(() => JSON.stringify(localStorage));
  for (const word of ["forest782", "Arboretum memory", "A walk before dawn"])
    expect(disk).not.toContain(word);
});
test("automatic locking removes insight dialog and filters on blur", async ({
  page: p,
}) => {
  await diary(p);
  await expect(p.locator(".reflections")).toBeVisible();
  await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(p.locator(".reflections")).toHaveCount(0);
  await expect(field(p, "Password")).toBeVisible();
});
