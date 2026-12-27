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
test("custom dashboard cards, greeting and startup persist after reload", async ({
  page: p,
}) => {
  await click(p, "Customize");
  const dialog = p.getByRole("dialog");
  await field(dialog, "Display name").fill("Sam");
  await field(dialog, "Open at startup").selectOption("Tasks");
  await dialog.getByRole("checkbox", { name: "Expenses" }).uncheck();
  await click(p, "Save dashboard");
  await expect(p.locator(".greeting")).toContainText("Sam");
  await expect(p.locator(".homeExpenses")).toHaveCount(0);
  await p.reload();
  await expect(p.locator("h1")).toHaveText("Tasks");
  await click(p, "Dashboard");
  await expect(p.locator(".homeExpenses")).toHaveCount(0);
});
test("task steps, project, repeat, scheduled block and completion stay connected", async ({
  page: p,
}) => {
  await click(p, "New task");
  await field(p, "Task name").fill("Client check");
  await field(p, "Project").fill("Office");
  await field(p, "New step").fill("Draft summary");
  await field(p, "New step").press("Enter");
  await field(p, "Repeat").selectOption("Weekly");
  await click(p, "Set time");
  await field(p, "Start time").fill("09:15");
  await click(p, "Save task");
  await expect(
    p.locator(".agendaEntry").filter({ hasText: "Client check" }),
  ).toBeVisible();
  await click(p, "Calendar");
  await p.locator(".slot").filter({ hasText: "Client check" }).first().click();
  await click(p, "Complete task");
  await click(p, "Save event");
  await click(p, "Tasks");
  await field(p, "Filter project").selectOption("Office");
  await expect(p.locator(".taskRow")).toHaveCount(2);
  await expect(p.locator(".isDone")).toHaveCount(1);
  await click(p, "Reopen Client check");
  await p
    .locator(".taskRow")
    .filter({ hasText: "Today" })
    .getByRole("button", { name: "Complete Client check" })
    .click();
  await expect(p.locator(".taskRow")).toHaveCount(2);
  const data = await state(p);
  expect(data.events.filter((e) => e.taskId)).toHaveLength(1);
  expect(data.tasks.find((t) => t.project === "Office").steps[0].title).toBe(
    "Draft summary",
  );
});
test("quick task, search, board drag and unscheduled edit", async ({
  page: p,
}) => {
  await click(p, "Tasks");
  await field(p, "Quick task").fill("Book appointment");
  await field(p, "Quick task").press("Enter");
  await click(p, "Board view");
  const card = p.locator(".taskRow").filter({ hasText: "Book appointment" });
  const target = p.locator(".taskBoard section").nth(1);
  // Keep the viewport stable between pointer down and the first drag event.
  await target.scrollIntoViewIfNeeded();
  await card.dragTo(target);
  await expect(target).toContainText("Book appointment");
  await p.keyboard.press("Control+k");
  await p.getByRole("textbox", { name: "Quick search" }).fill("book app");
  await p.getByRole("textbox", { name: "Quick search" }).press("Enter");
  await expect(field(p, "Status")).toHaveValue("In progress");
  await field(p, "Due date").fill("");
  await click(p, "Save task");
  await p
    .locator(".workTabs button")
    .filter({ hasText: "Unscheduled" })
    .click();
  await expect(p.locator(".taskRow")).toHaveCount(1);
  await expect(card).toContainText("No date");
});
test("persisted timer pauses and resumes across navigation and counts completed minutes once", async ({
  page: p,
}) => {
  await p.clock.install();
  await click(p, "Focus on Prepare for the DBMS exam");
  await field(p, "Duration in minutes").fill("1");
  await click(p, "Start timer");
  await click(p, "Tasks");
  await click(p, "Pause timer");
  await p.reload();
  await expect(p.locator(".homeFocus")).toContainText(
    "Prepare for the DBMS exam",
  );
  await click(p.locator(".homeFocus"), "Resume timer");
  await p.clock.fastForward(65000);
  await expect(p.locator(".homeFocus")).toContainText("1m today");
  await p.reload();
  expect(Object.values((await state(p)).focusLog)).toEqual([1]);
});
test("new series with a local poster, season picker, dashboard logging and scheduling", async ({
  page: p,
}) => {
  await click(p, "WatchVault");
  await click(p, "Add title");
  await field(p, "Title").fill("Slow train");
  await field(p, "Format").selectOption("Series");
  await field(p, "Episodes per season").fill("2, 4");
  await field(p, "Min per episode").fill("35");
  await field(p, "Shelf").fill("Sunday night");
  await field(p, "Upload poster").setInputFiles({
    name: "poster.png",
    mimeType: "image/png",
    buffer: await p.locator("h1").screenshot(),
  });
  await expect(p.locator(".filmForm img")).toHaveCount(1);
  await click(p, "Save title");
  await click(p, "Episodes for Slow train");
  await click(p, "Season 1 episode 2");
  await click(p, "Save progress");
  await expect(p.locator(".heroInfo")).toContainText("S2 · E1");
  await click(p, "Dashboard");
  await click(p, "Log next watch");
  await click(p, "WatchVault");
  await expect(p.locator(".heroInfo")).toContainText("S2 · E2");
  await click(p, "Schedule Slow train");
  await click(p, "Save event");
  await p.reload();
  const data = await state(p);
  expect(data.titles[0].poster).toMatch(/^data:image\/jpeg;base64,/);
  expect(data.titles[0].seen).toBe(3);
  const e = data.events.find((e) => e.title.includes("Slow train"));
  expect(e.end - e.start).toBe(35);
  expect(e.title).toContain("S2 · E2");
});
test("library discovery, filters, favorites and genre insights", async ({
  page: p,
}) => {
  await click(p, "WatchVault");
  await click(p, "Load sample library");
  await click(p, "Pick for me");
  await expect(p.locator(".heroInfo")).toContainText("Tonight’s pick");
  await field(p, "Shelf").selectOption("After dark");
  await expect(p.locator(".media article")).toHaveCount(2);
  await click(p, "Favorites only");
  await expect(p.locator(".media article")).toHaveCount(1);
  await click(p, "Clear filters");
  await click(p, "Statistics");
  await expect(p.locator(".cinemaInsights")).toContainText("7h 37m");
  await expect(p.locator(".genreBar")).toHaveCount(3);
});
test("bulk updates ignore hidden selections and keep the board on reload", async ({
  page: p,
}) => {
  await click(p, "Tasks");
  await click(p, "Board view");
  await click(p, "Select");
  await click(p, "Select visible");
  await field(p, "Filter project").selectOption("Studio");
  await field(p, "New project").fill("Archive");
  await field(p, "New priority").selectOption("Low");
  await click(p, "Apply changes");
  const { tasks } = await state(p);
  expect(
    tasks.filter((t) => t.project === "Archive" && t.priority === "Low"),
  ).toHaveLength(2);
  expect(tasks.filter((t) => t.sample)).toHaveLength(3);
  await p.reload();
  await click(p, "Tasks");
  await expect(p.locator(".taskBoard")).toBeVisible();
});
test("old profile restore removes dashboard settings, tasks and timers", async ({
  page: p,
}) => {
  await click(p, "Focus");
  await click(p, "Start timer");
  const legacy = await state(p);
  for (const k of ["tasks", "home", "focus", "focusLog"]) delete legacy[k];
  await click(p, "Settings");
  p.once("dialog", (d) => d.accept());
  await p.locator("input[type=file]").setInputFiles({
    name: "profile.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(legacy)),
  });
  await expect(p.locator(".timerBar")).toHaveCount(0);
  await p.reload();
  await expect(p.locator(".slot").first()).toBeVisible();
  await click(p, "Tasks");
  await expect(p.locator(".taskRow")).toHaveCount(0);
});
test("widget shows focus countdown and dashboard free slot opens a half-hour draft", async ({
  page: p,
}) => {
  await click(p, "Focus");
  await click(p, "Start timer");
  const popup = p.waitForEvent("popup");
  await click(p, "Widget");
  const w = await popup;
  await expect(w.locator(".widgetTimer")).toContainText("Focusing");
  await click(p.locator("aside"), "Pause timer");
  await expect(w.locator(".widgetTimer")).toContainText("Paused");
  await w.close();
  await btn(p, "Next").click();
  await p.locator(".freeWindow").click();
  await field(p, "Title").fill("Reserve half-hour");
  await click(p, "Save event");
  const saved = (await state(p)).events.find(
    (e) => e.title === "Reserve half-hour",
  );
  expect(saved.end - saved.start).toBe(30);
});
test("watchlist carousel stays open and one-click progress can be undone", async ({
  page: p,
}) => {
  await click(p, "WatchVault");
  await click(p, "Load sample library");
  await click(p.locator("nav"), "Watchlist");
  await click(p, "Pick for me");
  const first = await p.locator(".heroInfo h2").textContent();
  await click(p, "Next pick");
  await expect(p.locator(".heroInfo h2")).not.toHaveText(first);
  await click(p, "Dashboard");
  await click(p, "Log next watch");
  await expect(p.locator(".nowPlaying")).toContainText("S2 · E1");
  await click(p, "Undo");
  await expect(p.locator(".nowPlaying")).toContainText("S1 · E5");
});
test("history counts rewatches and undo restores the previous total", async ({
  page: p,
}) => {
  await click(p, "WatchVault");
  await click(p, "Load sample library");
  await click(p, "Watch history");
  await expect(p.locator(".logItem")).toHaveCount(0);
  await click(p, "Close");
  await click(p, "Log S1 · E5");
  await click(p, "Undo");
  expect((await state(p)).viewings).toHaveLength(0);
  await click(p, "Rewatch");
  await click(p.locator(".media"), "Mark watched");
  await click(p, "Rewatch");
  await click(p.locator(".media"), "Mark watched");
  await p.reload();
  await click(p, "WatchVault");
  await click(p, "Watch history");
  await expect(p.locator(".logItem")).toHaveCount(2);
  await expect(p.locator(".logTotals")).toContainText("3h 30m");
  await field(p, "Search history").fill("unknown");
  await expect(p.locator(".logItem")).toHaveCount(0);
  await field(p, "Search history").fill("paper");
  p.once("dialog", (d) => d.accept());
  await btn(p, "Remove viewing of Paper Skies").first().click();
  await expect(p.locator(".logItem")).toHaveCount(1);
  expect(
    (await state(p)).titles.find((t) => t.name === "Paper Skies").seen,
  ).toBe(1);
});
test("dashboard transactions share exact amounts with the expense sheet", async ({
  page: p,
}) => {
  await click(p, "Quick transaction");
  await field(p, "Description").fill("Travel ticket");
  await field(p, "Amount in INR").fill("125.50");
  await click(p, "Save transaction");
  await expect(p.locator(".homeExpenses")).toContainText("₹125.50");
  await click(p, "Quick transaction");
  await click(p, "Income");
  await field(p, "Description").fill("Consulting");
  await field(p, "Amount in INR").fill("-250");
  await click(p, "Save transaction");
  await expect(p.getByRole("alert")).toContainText("positive");
  await field(p, "Amount in INR").fill("250");
  await click(p, "Save transaction");
  await p.reload();
  await expect(p.locator(".homeExpenses")).toContainText("₹125.50");
  await click(p, "Expenses");
  await expect(field(p, "label 1")).toHaveValue("Travel ticket");
  expect((await state(p)).rows.map((r) => r.amount)).toEqual([12550, 25000]);
});
