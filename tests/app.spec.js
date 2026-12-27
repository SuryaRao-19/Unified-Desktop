import { test, expect } from "@playwright/test";
const button = (p, name) => p.getByRole("button", { name, exact: true });
const goto = (p, name) => button(p, name).click();
const title = (p, t) => p.getByLabel("Title", { exact: true }).fill(t);
const view = (p, v) => p.getByLabel("Calendar view").selectOption(v);
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
  await page.goto("/#calendar");
  await expect(page.locator(".slot").first()).toBeVisible();
});
test("calendar create, edit, filter, remove, undo and persist", async ({
  page: p,
}) => {
  await goto(p, "Clear sample events");
  await goto(p, "New event");
  await title(p, "Exam A");
  await goto(p.getByRole("dialog"), "Exam");
  await goto(p, "Save event");
  await p.reload();
  await p.getByText("Exam A").click();
  await title(p, "Exam B");
  await goto(p, "Save event");
  await goto(p, "Exam");
  await expect(p.getByText("Exam B")).toHaveCount(0);
  await goto(p, "Exam");
  await view(p, "Month");
  await p.getByText("Exam B").click();
  await goto(p, "Delete event");
  await expect(p.getByText("Exam B")).toHaveCount(0);
  await goto(p, "Undo");
  await view(p, "Agenda");
  await p.getByLabel("Search events").fill("exam");
  await expect(p.locator(".row")).toContainText("Exam B");
  await view(p, "Day");
  await expect(p.locator(".slot")).toHaveCount(1);
});
test("weekly timetable and occurrence exceptions", async ({ page: p }) => {
  await goto(p, "Clear sample events");
  await goto(p, "Timetable");
  await goto(p, "Alerts on");
  await goto(p, "New class");
  await title(p, "Systems");
  await goto(p, "Save event");
  await p.locator(".toolbar").getByLabel("Next").click();
  await p.getByText("Systems").click();
  await goto(p, "Delete event");
  await expect(p.locator(".slot")).toHaveCount(0);
  await p.locator(".toolbar").getByLabel("Next").click();
  await expect(p.locator(".slot")).toContainText("Systems");
  await p.reload();
  await goto(p, "Timetable");
  await expect(button(p, "Alerts off")).toBeVisible();
});
test("WatchVault sample library, filtering, moves and progress", async ({
  page: p,
}) => {
  await goto(p, "WatchVault");
  await goto(p, "Load sample library");
  await goto(p.locator("nav"), "Watched");
  await goto(p, "List view");
  await p.getByLabel("Search titles").fill("mystery");
  await expect(p.locator(".list article")).toHaveCount(1);
  await goto(p, "4/10 episodes");
  await goto(p.locator("nav"), "Watchlist");
  await p.getByLabel("Priority").selectOption("High");
  await goto(p, "Move to watched");
  await goto(p, "Statistics");
  await expect(
    p.getByText("12 of 22 episodes", { exact: false }),
  ).toBeVisible();
  await p.reload();
  await goto(p, "WatchVault");
  await expect(p.getByText("Lost in Kyoto")).toBeVisible();
});
test("watchlist creation and editing", async ({ page: p }) => {
  await goto(p, "Settings");
  await p.getByLabel("Default collection").selectOption("Watchlist");
  await goto(p, "WatchVault");
  await p.locator("header").getByText("Add title").click();
  await title(p, "Our film");
  await expect(
    p.getByRole("combobox", { name: "Collection", exact: true }),
  ).toHaveValue("Watchlist");
  await goto(p, "Save title");
  await goto(p, "Our film");
  await p.getByRole("checkbox", { name: "Favorite" }).check();
  await goto(p, "Save title");
  await goto(p.locator("nav"), "Watchlist");
  await goto(p, "Favorites only");
  await expect(button(p, "Our film")).toBeVisible();
});
test("expenses entry, Excel download, import and undo", async ({ page: p }) => {
  await goto(p, "Expenses");
  await goto(p, "Add row");
  await p.getByLabel("label 1").fill("Books");
  await p.getByLabel("amount 1").fill("100.25");
  await p.getByLabel("amount 1").blur();
  await expect(p.locator(".stats h2").first()).toHaveText("₹100.25");
  const pending = p.waitForEvent("download");
  await goto(p, "Excel");
  const file = await pending;
  p.once("dialog", (d) => d.accept());
  await p.locator("input[type=file]").setInputFiles({
    name: "budget.xlsx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: await (
      await import("node:fs/promises")
    ).readFile(await file.path()),
  });
  await expect(p.locator(".stats h2").first()).toHaveText("₹200.50");
  await goto(p, "Undo edit");
  await expect(p.locator(".stats h2").first()).toHaveText("₹100.25");
});
test("private diary locks and ordinary backup excludes diary", async ({
  page: p,
}) => {
  const pass = "only a test password";
  await goto(p, "Journal");
  await p.getByLabel("Password", { exact: true }).fill(pass);
  await p.getByLabel("Confirm password").fill(pass);
  await goto(p, "Create journal");
  await p.getByLabel("Diary entry").fill("Synthetic entry 777");
  await expect(p.getByRole("status")).toContainText("Saved");
  expect(await p.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "Synthetic entry",
  );
  await p.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(p.getByLabel("Diary entry")).toHaveCount(0);
  await p.getByLabel("Password", { exact: true }).fill("wrong password");
  await goto(p, "Unlock journal");
  await expect(p.getByRole("alert")).toBeVisible();
  await p.getByLabel("Password", { exact: true }).fill(pass);
  await goto(p, "Unlock journal");
  await expect(p.getByLabel("Diary entry")).toHaveValue("Synthetic entry 777");
  await goto(p, "Settings");
  const pending = p.waitForEvent("download");
  await goto(p, "Backup");
  const json = await (
    await import("node:fs/promises")
  ).readFile(await (await pending).path(), "utf8");
  expect(json).not.toContain("ciphertext");
  expect(json).not.toContain("Synthetic entry");
});
test("themes, backup and restore", async ({ page: p }) => {
  await goto(p, "Settings");
  await goto(p, "Dark");
  await goto(p, "Teal");
  const pending = p.waitForEvent("download");
  await goto(p, "Backup");
  const path = await (await pending).path();
  await goto(p, "Reset preferences");
  await goto(p, "Calendar");
  await goto(p, "Clear sample events");
  await goto(p, "Settings");
  p.once("dialog", (d) => d.accept());
  await p.locator("input[type=file]").setInputFiles(path);
  await expect(p.locator(".app")).toHaveClass(/dark/);
  await goto(p, "Calendar");
  await expect(p.locator(".slot").first()).toBeVisible();
});
test("desktop widget sync", async ({ page: p }) => {
  const popup = p.waitForEvent("popup");
  await goto(p, "Widget");
  const w = await popup;
  await expect(w.getByText("Planner")).toBeVisible();
  await goto(p, "Clear sample events");
  await expect(w.getByText("No events this week")).toBeVisible();
});
test("drag to create, move and resize with undo", async ({ page: p }) => {
  await goto(p, "Clear sample events");
  const column = await p.locator(".column").first().boundingBox();
  const x = column.x + column.width / 2,
    y = column.y + 72 * 9;
  async function drag(a, b, c, d) {
    await p.mouse.move(a, b);
    await p.mouse.down();
    await p.mouse.move(c, d, { steps: 12 });
    await p.mouse.up();
  }
  await drag(x, y, x, y + 108);
  await expect(p.getByLabel("Starts")).toHaveValue("09:00");
  await expect(p.getByLabel("Ends", { exact: true })).toHaveValue("10:30");
  await title(p, "Dragged");
  await goto(p, "Save event");
  await drag(x, y + 15, x + column.width, y + 87);
  const slot = p.locator(".column").nth(1).locator(".slot");
  await expect(slot).toContainText("10 AM – 11:30 AM");
  const rect = await slot.boundingBox();
  await drag(
    rect.x + 25,
    rect.y + rect.height - 2,
    rect.x + 25,
    rect.y + rect.height + 36,
  );
  await expect(slot).toContainText("10 AM – 12 PM");
  await goto(p, "Undo");
  await expect(slot).toContainText("10 AM – 11:30 AM");
});
test("keyboard shortcuts, modal escape and day selection", async ({
  page: p,
}) => {
  await p.keyboard.press("m");
  await expect(p.locator(".month")).toBeVisible();
  await p.keyboard.press("c");
  await title(p, "Monday design");
  await p.keyboard.press("Escape");
  await expect(p.locator("dialog")).toHaveCount(0);
  await p.keyboard.press("d");
  await expect(p.locator(".column")).toHaveCount(1);
  await p.keyboard.press("/");
  await expect(p.getByLabel("Search events")).toBeFocused();
});
test("diary backup restores into an empty profile and locks on timeout", async ({
  page: p,
}) => {
  const pass = "testing recovery 123";
  await goto(p, "Journal");
  await p.getByLabel("Password", { exact: true }).fill(pass);
  await p.getByLabel("Confirm password").fill(pass);
  await goto(p, "Create journal");
  await p.getByLabel("Diary entry").fill("Recovery example");
  await expect(p.getByRole("status")).toContainText("Saved");
  await goto(p, "Lock journal");
  const pending = p.waitForEvent("download");
  await goto(p, "Encrypted backup");
  const backup = await (await pending).path();
  await p.evaluate(() => localStorage.removeItem("unified-journal-1"));
  await p.reload();
  await goto(p, "Journal");
  await p.locator("input[type=file]").setInputFiles(backup);
  await p.getByLabel("Password", { exact: true }).fill(pass);
  await goto(p, "Verify and restore");
  await expect(p.getByLabel("Diary entry")).toHaveValue("Recovery example");
  await p.clock.install();
  await p.keyboard.press("Tab");
  await p.clock.fastForward(301000);
  await expect(button(p, "Unlock journal")).toBeVisible();
});
test("invalid restore leaves the original profile usable", async ({
  page: p,
}) => {
  await goto(p, "Settings");
  const alert = p.waitForEvent("dialog");
  const restore = p.locator("input[type=file]").setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":2}'),
  });
  const dialog = await alert;
  expect(dialog.message()).toContain("Unable to restore");
  await dialog.accept();
  await restore;
  await goto(p, "Calendar");
  await expect(p.locator(".slot").first()).toBeVisible();
});
test("multi-row paste, category calculation and row undo", async ({
  page: p,
}) => {
  await goto(p, "Expenses");
  p.once("dialog", (d) => d.accept());
  await p.locator(".ledger").evaluate((el) => {
    const data = new DataTransfer();
    data.setData(
      "text/plain",
      "2026-12-25\tLunch\tFood\tUPI\t250\n2026-12-25\tFuel\tCard\tUPI\t1500\n2026-12-25\tProduce\tFood\tCash\t2450",
    );
    el.dispatchEvent(
      new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData: data,
      }),
    );
  });
  await expect(p.locator("output")).toHaveText("₹4,200.00");
  await p.getByLabel("Expense formula").fill('=SUMIF(C:C,"Food",E:E)');
  await expect(p.locator("output")).toHaveText("₹2,700.00");
  await goto(p, "Undo edit");
  await expect(p.locator("output")).toHaveText("₹0.00");
});
test("system appearance reacts to OS changes and narrow navigation works", async ({
  page: p,
}) => {
  await goto(p, "Settings");
  await goto(p, "System");
  await p.emulateMedia({ colorScheme: "dark" });
  await expect(p.locator(".app")).toHaveClass(/dark/);
  await p.emulateMedia({ colorScheme: "light" });
  await expect(p.locator(".app")).not.toHaveClass(/dark/);
  await p.setViewportSize({ width: 760, height: 620 });
  await goto(p, "Calendar");
  await goto(p, "Open sidebar");
  await goto(p, "Journal");
  await expect(button(p, "Create journal")).toBeVisible();
});
test("event reminder is delivered once and paused classes stay quiet", async ({
  page: p,
}) => {
  await p.clock.install({
    time: await p.evaluate(() => new Date("2026-12-26T08:44:00").getTime()),
  });
  await p.reload();
  await goto(p, "Clear sample events");
  await goto(p, "Timetable");
  await goto(p, "Alerts on");
  await goto(p, "New class");
  await title(p, "Quiet class");
  await goto(p, "Save event");
  await goto(p, "Calendar");
  await goto(p, "New event");
  await title(p, "Exam reminder");
  await goto(p, "Save event");
  await p.clock.fastForward(61000);
  await expect(p.getByRole("alert")).toContainText("Exam reminder");
  await goto(p, "Dismiss");
  await p.clock.fastForward(60000);
  await expect(p.getByRole("alert")).toHaveCount(0);
});
