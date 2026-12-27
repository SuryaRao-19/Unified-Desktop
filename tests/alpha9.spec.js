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
test("presets, accent override, density and typography persist", async ({
  page: p,
}) => {
  await click(p, "Settings");
  for (const name of [
    "Sage",
    "Sandstone",
    "Glacier",
    "Graphite",
    "OLED",
    "Porcelain",
    "Midnight",
  ]) {
    await click(p, name);
    await expect(btn(p, name)).toHaveAttribute("aria-pressed", "true");
  }
  await click(p, "Teal");
  await set(p, "Typeface", "Serif headings");
  await set(p, "Density", "Compact");
  await field(p, "Reduce motion").check();
  await p.reload();
  await expect(p.locator(".app")).toHaveClass(/dark/);
  await expect(p.locator(".app")).toHaveAttribute("data-spacing", "Compact");
  await expect(p.locator(".app")).toHaveAttribute("data-still", "true");
  await click(p, "Settings");
  await click(p, "Reset preferences");
  await expect(p.locator(".app")).not.toHaveClass(/dark/);
});
test("drag cards across rows and resize in Customize", async ({ page: p }) => {
  await p.locator(".homeJournal .cardGrip").dragTo(p.locator(".homeSchedule"));
  await expect(p.locator(".homeGrid section").first()).toHaveClass(
    /homeJournal/,
  );
  await click(p, "Customize");
  await set(p, "Journal width", "Full");
  await click(p, "Save dashboard");
  await p.reload();
  await expect(p.locator(".homeGrid section").first()).toHaveAttribute(
    "data-width",
    "Full",
  );
});
test("calendar year heatmap, date drill-down and alternate time scale", async ({
  page: p,
}) => {
  await click(p, "Calendar");
  await p.keyboard.press("y");
  await expect(p.locator(".yearView article")).toHaveCount(12);
  await expect(p.locator(".yearView button")).toHaveCount(365);
  await p.locator(".yearView [aria-current=date]").click();
  await expect(p.locator(".column")).toHaveCount(1);
  await click(p, "Calendar display");
  await set(p, "Second time zone", "America/New_York");
  await set(p, "Hour height", "90");
  await field(p, "Show daily workload bars").uncheck();
  await click(p, "Apply display");
  await expect(p.locator(".loadMark")).toHaveCount(0);
  await expect(p.locator(".timeline")).toHaveCSS("height", "2160px");
  await expect(p.locator(".axis em")).toHaveCount(23);
  await p.reload();
  await click(p, "Calendar");
  await expect(p.locator(".daynames em")).toHaveText("New York");
});
test("quick search reviews natural language and task creation", async ({
  page: p,
}) => {
  await p.keyboard.press("Control+k");
  const q = p.getByRole("textbox", { name: "Quick search" });
  await q.fill("Sync every other Monday 9am-10am remind 5m #Work @ Studio");
  await q.press("Enter");
  await expect(field(p, "Location")).toHaveValue("Studio");
  await expect(field(p, "Repeat interval (weeks)")).toHaveValue("2");
  await expect(p.getByRole("combobox", { name: "Remind me" })).toHaveValue("5");
  await click(p, "Save event");
  const e = (await state(p)).events.at(-1);
  expect(e).toMatchObject({
    date: "2026-12-28",
    interval: 2,
    title: "Sync",
    type: "Work",
  });
  await p.keyboard.press("Control+k");
  await p
    .getByRole("textbox", { name: "Quick search" })
    .fill("task Organize my desk");
  await p.getByRole("textbox", { name: "Quick search" }).press("Enter");
  await click(p, "Save task");
  expect((await state(p)).tasks[0].title).toBe("Organize my desk");
});
test("review dropped task, book linked block and undo", async ({ page: p }) => {
  await click(p, "Calendar");
  await click(p, "Task tray");
  const target = p.locator(".column").nth(3);
  const from = p.locator(".shelfTask").first();
  const title = await from.locator("b").innerText();
  await from.dragTo(target, { targetPosition: { x: 20, y: 72 * 13 } });
  await expect(field(p, "Title")).toHaveValue(title);
  await expect(field(p, "Starts")).toHaveValue("13:00");
  await click(p, "Save event");
  await expect(p.locator(".shelfTask")).toHaveCount(3);
  expect((await state(p)).events.at(-1).taskId).toBeTruthy();
  await click(p, "Undo");
  await expect(p.locator(".shelfTask")).toHaveCount(4);
});
test("review and reschedule an unfinished task without changing its deadline", async ({
  page: p,
}) => {
  await click(p, "Calendar");
  await p.keyboard.press("b");
  await p.locator(".shelfTask").first().click();
  await field(p, "Date").fill("2026-12-18");
  await click(p, "Save event");
  const old = await state(p);
  await click(p, "Reschedule missed · 1");
  await click(p, "Reschedule 1");
  const next = await state(p);
  expect(next.events.at(-1).date >= "2026-12-23").toBe(true);
  expect(next.tasks).toEqual(old.tasks);
  await click(p, "Undo");
  expect((await state(p)).events).toEqual(old.events);
});
test("context actions save, use and remove templates", async ({ page: p }) => {
  await click(p, "Calendar");
  await p.locator(".slot").first().click({ button: "right" });
  await click(p, "Save as template");
  await click(p, "Dismiss");
  await click(p, "Event templates");
  await p
    .locator(".templateList .line")
    .first()
    .locator("button")
    .first()
    .click();
  await expect(field(p, "Date")).toHaveValue("2026-12-23");
  await click(p, "Save event");
  expect((await state(p)).events).toHaveLength(23);
  await click(p, "Event templates");
  await p.locator('[aria-label^="Remove template"]').click();
  expect((await state(p)).templates).toHaveLength(0);
});
test("custom repeat with edit following preserves first occurrence", async ({
  page: p,
}) => {
  await click(p, "Calendar");
  await click(p, "Clear sample events");
  await click(p, "New event");
  await field(p, "Title").fill("Studio hours");
  await set(p, "Repeat", "Custom days");
  await p.locator(".dayPills").getByText("Fri").click();
  await click(p, "Save event");
  await expect(p.locator(".slot")).toHaveCount(2);
  await p.locator(".slot").last().click();
  await set(p, "Apply to", "future");
  await field(p, "Title").fill("Studio II");
  await click(p, "Save event");
  const events = (await state(p)).events;
  expect(events[0].until).toBe("2026-12-24");
  expect(events[1].title).toBe("Studio II");
  await expect(p.locator(".slot")).toHaveCount(2);
});
test("quick capture, clash alternatives and focus view", async ({
  page: p,
}) => {
  await p.keyboard.press("Control+Shift+f");
  await expect(p.locator("aside")).not.toBeVisible();
  await p.keyboard.press("Escape");
  await p.keyboard.press("Control+Shift+e");
  await field(p, "Event, date and time").fill("Meeting today at 10am");
  await click(p, "Review event");
  await p.locator(".alternatives button").first().click();
  await expect(field(p, "Starts")).toHaveValue("12:00");
  await click(p, "Save event");
  await p.keyboard.press("Control+k");
  await click(p.locator("dialog"), "Expenses");
  await expect(p.locator(".commandBox")).toContainText("No results");
});
test("overlays stay separate from appointments and open linked records", async ({
  page: p,
}) => {
  await click(p, "Calendar");
  await click(p, "Calendar display");
  await field(p, "Open task deadlines").check();
  await field(p, "Upcoming bills").check();
  await click(p, "Apply display");
  await expect(p.locator(".dueChip")).toHaveCount(4);
  await expect(p.locator(".slot")).toHaveCount(22);
  await p.locator(".dueChip").first().click();
  await expect(field(p, "Status")).toBeVisible();
  await click(p.locator("dialog"), "Close");
  await set(p, "Calendar view", "Month");
  await expect(p.locator(".dueChip")).toHaveCount(4);
  expect((await state(p)).events).toHaveLength(22);
});
test("jump across years and create a timed event via a trailing date", async ({
  page: p,
}) => {
  await click(p, "Calendar");
  await p.keyboard.press("j");
  await field(p, "Go to").fill("2032-02-29");
  await click(p, "Show date");
  await expect(p.locator(".dateJump")).toContainText("February 2032");
  await click(p, "Quick add");
  await field(p, "Event, date and time").fill("Coffee at 3pm tomorrow");
  await click(p, "Review event");
  await expect(field(p, "Starts")).toHaveValue("15:00");
  await expect(field(p, "Date")).toHaveValue("2026-12-24");
});
test("duplicate via Alt drag creates an independent appointment", async ({
  page: p,
}) => {
  await click(p, "Calendar");
  const slot = p.locator(".slot").first();
  const box = await slot.boundingBox();
  await p.keyboard.down("Alt");
  await p.mouse.move(box.x + 15, box.y + 12);
  await p.mouse.down();
  await p.mouse.move(box.x + 15, box.y + 156, { steps: 10 });
  await p.mouse.up();
  await p.keyboard.up("Alt");
  const events = (await state(p)).events;
  expect(events.at(-1).id).not.toBe(events[0].id);
  expect(events.at(-1).start).toBe(events[0].start + 120);
  expect(events).toHaveLength(23);
});
test("Valley landscape follows local time and the selected profile persists", async ({
  page: p,
}) => {
  await click(p, "Customize");
  await click(p, "Valley");
  await click(p, "Save dashboard");
  await expect(p.locator(".valley.day")).toBeVisible();
  await p.clock.setFixedTime(new Date("2026-12-23T21:20:00"));
  await p.reload();
  await expect(p.locator(".valley.night")).toBeVisible();
});
