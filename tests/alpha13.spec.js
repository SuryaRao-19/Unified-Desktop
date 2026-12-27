import { test, expect } from "@playwright/test";
const btn = (p, name) => p.getByRole("button", { name, exact: true });
const click = (p, name) => btn(p, name).click();
const field = (p, name) => p.getByLabel(name, { exact: true });
const state = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("unified-v2")));
const set = (p, name, value) =>
  p.getByRole("combobox", { name, exact: true }).selectOption(value);
test.beforeEach(async ({ page: p }) => {
  p.on("pageerror", (e) => {
    throw e;
  });
  await p.clock.setFixedTime(new Date("2026-12-23T10:20:00"));
  await p.goto("/");
  await expect(p.locator("h1")).toHaveText("Dashboard");
});
async function create(p) {
  await click(p, "Projects");
  await click(p, "New project");
  await field(p, "Project name").fill("Spring exhibition");
  await field(p, "Outcome").fill("Complete three framed prints");
  await field(p, "Target date").fill("2027-03-15");
  await click(p, "Teal project");
  await click(p, "Save project");
  await expect(p.locator(".projectHero")).toContainText("Spring exhibition");
}
test("project creation, task assignment, rename and search across reload", async ({
  page: p,
}) => {
  await create(p);
  await click(p, "New task");
  await expect(field(p, "Project")).toHaveValue("Spring exhibition");
  await field(p, "Task name").fill("Order paper");
  await click(p, "Save task");
  await click(p, "Edit project");
  await field(p, "Project name").fill("Spring showcase");
  await click(p, "Save project");
  expect(
    (await state(p)).tasks.find((t) => t.title === "Order paper").project,
  ).toBe("Spring showcase");
  await p.reload();
  await expect(p.locator("h1")).toHaveText("Dashboard");
  await p.keyboard.press("Control+k");
  await p.getByRole("textbox", { name: "Quick search" }).fill("showcase");
  await p
    .locator(".commandBox button")
    .filter({ hasText: "Spring showcase" })
    .first()
    .click();
  await expect(p.locator(".projectHero")).toContainText("Spring showcase");
  await expect(p.locator(".atlasPanel .taskName")).toHaveText("Order paper");
});
test("milestone creation, edit, completion and project archive", async ({
  page: p,
}) => {
  await create(p);
  await click(p, "Add milestone");
  await field(p, "Milestone name").fill("Opening night");
  await click(p, "Save milestone");
  await p.locator(".markEdit").click();
  await field(p, "Milestone name").fill("First preview");
  await click(p, "Save milestone");
  await field(p, "Milestone First preview").check();
  await click(p, "Pin project");
  p.on("dialog", (d) => d.accept());
  await click(p, "Archive project");
  await expect(btn(p, "Archived")).toHaveAttribute("aria-pressed", "true");
  await click(p, "Open project Spring exhibition");
  await expect(field(p, "Milestone First preview")).toBeChecked();
  await click(p, "Restore project");
  await expect(btn(p, "Open project Spring exhibition")).toBeVisible();
});
test("scheduling a subset opens calendar and undo preserves project", async ({
  page: p,
}) => {
  await click(p, "Projects");
  await click(p, "Open project Studio");
  await click(p, "Schedule project");
  await p.locator("dialog input[type=checkbox]").first().uncheck();
  await click(p, "Book 1 block");
  expect((await state(p)).events.filter((e) => e.taskId)).toHaveLength(1);
  await p.locator(".toast button").getByText("Undo").click();
  expect((await state(p)).events.some((e) => e.taskId)).toBeFalsy();
});
test("visual activity selection distinguishes positive bars and zero days", async ({
  page: p,
}) => {
  await click(p, "Review week");
  const bars = p.locator(".reviewGraph button div span:first-child");
  expect((await bars.nth(2).boundingBox()).height).toBeGreaterThan(100);
  expect((await bars.first().boundingBox()).height).toBeLessThan(5);
  await p
    .locator(".reviewMetrics button")
    .filter({ hasText: "Calendar" })
    .click();
  await click(p, "Inspect 2026-12-21");
  await expect(p.locator(".breakdown h2")).toContainText("Monday");
  await click(p, "Open day");
  await expect(p.locator("nav [aria-current]")).toHaveText("Calendar");
});
test("rollover selection changes deadlines only and supports undo", async ({
  page: p,
}) => {
  await click(p, "Weekly review");
  await click(p, "Carry forward");
  await field(p, "Carry Pick up groceries").check();
  await field(p, "New deadline").fill("2027-01-01");
  await click(p, "Move 1 task");
  const due = async () =>
    (await state(p)).tasks.find((t) => t.title === "Pick up groceries").due;
  expect(await due()).toBe("2027-01-01");
  await click(p, "Undo");
  expect(await due()).toBe("2026-12-23");
});
test("report exports seven days with independently optional finance columns", async ({
  page: p,
}) => {
  await click(p, "Weekly review");
  await click(p, "Show spending");
  for (const enabled of [false, true]) {
    await click(p, "Export report");
    if (enabled) await field(p, "Include expense and income totals").check();
    const download = p.waitForEvent("download");
    await click(p, "Download CSV");
    const file = await download;
    expect(file.suggestedFilename()).toBe("Weekly-review-2026-12-21.csv");
    const content = await (
      await import("node:fs/promises")
    ).readFile(await file.path(), "utf8");
    expect(content.split("\r\n")).toHaveLength(8);
    expect(content.includes("Expenses INR")).toBe(enabled);
    expect(content).not.toContain("Pick up groceries");
  }
});
test("new themes, dashboard scene and startup choice survive reload", async ({
  page: p,
}) => {
  await click(p, "Settings");
  await click(p, "Blossom");
  await click(p, "Fjord");
  await expect(p.locator(".app")).toHaveClass(/dark/);
  await click(p, "Dashboard");
  await click(p, "Customize");
  await click(p, "Terraces");
  await p.locator("dialog select").first().selectOption("Projects");
  await click(p, "Save dashboard");
  await p.reload();
  await expect(p.locator("h1")).toHaveText("Projects");
  await click(p, "Dashboard");
  await expect(p.locator(".terraces")).toBeVisible();
});
test("two-week project timeline drills into a due task and shifts by week", async ({
  page: p,
}) => {
  await click(p, "Projects");
  const cell = btn(p, "Studio on 2026-12-23, 1 items");
  await cell.click();
  await p.locator("dialog .atlasRow").first().click();
  await expect(field(p, "Task name")).toHaveValue("Review the design brief");
  await click(p, "Close");
  await click(p, "Later timeline");
  await expect(cell).toHaveCount(0);
  await click(p, "Today");
  await expect(cell).toBeEnabled();
});
test("weekly goal copy, persisted progress and Excel export", async ({
  page: p,
}) => {
  await click(p, "Weekly review");
  await click(p, "Weekly goals");
  await field(p, "Tasks to finish").fill("1");
  await field(p, "Focus minutes").fill("90");
  await click(p, "Save goals");
  await expect(p.locator(".goalBands")).toContainText("Goal met");
  await click(p, "Next");
  await click(p, "Weekly goals");
  await click(p, "Copy prior goals");
  await expect(field(p, "Focus minutes")).toHaveValue("90");
  await click(p, "Save goals");
  await p.reload();
  await click(p, "Weekly review");
  await expect(p.locator(".goalBands")).toContainText("1h 30m");
  await click(p, "Export report");
  const pending = p.waitForEvent("download");
  await click(p, "Download Excel");
  const file = await pending;
  expect(file.suggestedFilename()).toMatch(/\.xlsx$/);
  expect(await file.failure()).toBeNull();
});
test("pinned projects open from dashboard and can be hidden", async ({
  page: p,
}) => {
  await create(p);
  await click(p, "Pin project");
  await click(p, "Dashboard");
  await p.locator(".projectPins button").click();
  await expect(p.locator(".projectHero")).toContainText("Spring exhibition");
  await click(p, "Dashboard");
  await click(p, "Customize");
  await field(p, "Show pinned projects").uncheck();
  await click(p, "Save dashboard");
  await expect(p.locator(".projectPins")).toHaveCount(0);
});
test("eight-week trend opens the chosen week and updates the detail date", async ({
  page: p,
}) => {
  await click(p, "Weekly review");
  await click(p, "8-week trend");
  await expect(p.locator(".trendView button")).toHaveCount(8);
  await click(p, "Review week of 2026-12-14");
  await expect(field(p, "Review a date")).toHaveValue("2026-12-14");
  await expect(p.locator(".reviewGraph button")).toHaveCount(7);
});
test("project list filters and sorts existing task groups", async ({
  page: p,
}) => {
  await click(p, "Projects");
  await click(p, "Project list");
  await field(p, "Sort projects").selectOption("Progress");
  const cards = p.locator(".projectList .projectCard");
  await expect(cards.first()).toContainText("Personal");
  await field(p, "Find project").fill("STU");
  await expect(cards).toHaveCount(2);
  await click(p, "Project cards");
  await expect(p.locator(".projectList")).toHaveCount(0);
});
test("restoring Alpha 11 data clears later projects and targets", async ({
  page: p,
}) => {
  await click(p, "Settings");
  await click(p, "Sage");
  const previous = await state(p);
  await create(p);
  await click(p, "Weekly review");
  await click(p, "Weekly goals");
  await field(p, "Tasks to finish").fill("5");
  await click(p, "Save goals");
  const before = await state(p);
  expect(before.projects[0].name).toBe("Spring exhibition");
  expect(before.reviewTargets["2026-12-21"].completed).toBe(5);
  await click(p, "Settings");
  p.once("dialog", (dialog) => dialog.accept());
  await p
    .locator('input[type="file"]')
    .setInputFiles({
      name: "legacy.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(previous)),
    });
  await expect.poll(async () => (await state(p)).projects).toBeUndefined();
  expect((await state(p)).reviewTargets).toBeUndefined();
  await click(p, "Projects");
  await expect(p.locator(".projectCard")).toHaveCount(3);
});
test("narrow dashboard, task titles and review chart stay readable", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 850 });
  await p.reload();
  const nav = async (name) => {
    if (await btn(p, "Open sidebar").isVisible())
      await click(p, "Open sidebar");
    await click(p, name);
  };
  const check = async () =>
    expect(
      await p.locator("main").evaluate((m) => m.scrollWidth - m.clientWidth),
    ).toBeLessThanOrEqual(1);
  await expect(btn(p, "Customize")).toBeVisible();
  await check();
  await nav("Projects");
  await check();
  await click(p, "Open project Studio");
  await check();
  expect(
    (await p.locator(".taskName").first().boundingBox()).width,
  ).toBeGreaterThan(120);
  await nav("Weekly review");
  await click(p, "Show spending");
  await check();
});
