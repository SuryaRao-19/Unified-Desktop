import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
const by = (p, name) => p.getByRole("button", { name, exact: true });
const click = (p, name) => by(p, name).click();
const field = (p, name) => p.getByLabel(name, { exact: true });
test.beforeEach(async ({ page: p }) => {
  p.on("pageerror", (e) => {
    throw e;
  });
  await p.goto("/#calendar");
  await expect(p.locator(".slot").first()).toBeVisible();
});
test("quick entry, all-day row and exported dates", async ({ page: p }) => {
  await click(p, "Clear sample events");
  await click(p, "Quick add");
  await field(p, "Event, date and time").fill("Holiday 2027-01-02 all day");
  await click(p, "Review event");
  await expect(field(p, "All day")).toBeChecked();
  await click(p, "Save event");
  await expect(p.locator(".allDay")).toContainText("Holiday");
  await expect(p.locator(".slot")).toHaveCount(0);
  await click(p, "Export schedule");
  const pending = p.waitForEvent("download");
  await click(p, "Download .ics");
  const content = await readFile(await (await pending).path(), "utf8");
  expect(content).toContain("DTSTART;VALUE=DATE:20270102");
  expect(content).toContain("DTEND;VALUE=DATE:20270103");
});
test("overnight event spans two columns and is edited from the second day", async ({
  page: p,
}) => {
  await click(p, "Clear sample events");
  await click(p, "Quick add");
  await field(p, "Event, date and time").fill(
    "Late shift 2026-12-31 at 11pm for 2 hours",
  );
  await click(p, "Review event");
  await expect(field(p, "Ends next day")).toBeChecked();
  await field(p, "Location").fill("Library");
  await click(p, "Save event");
  await expect(p.locator(".slot")).toHaveCount(2);
  await p.locator(".slot").last().click();
  await expect(field(p, "Date")).toHaveValue("2026-12-31");
  await expect(field(p, "Location")).toHaveValue("Library");
  await click(p, "Delete event");
  await expect(p.locator(".slot")).toHaveCount(0);
});
test("free time suggestions create a block and report conflicts on copy", async ({
  page: p,
}) => {
  await click(p, "Clear sample events");
  await click(p, "Find time");
  await field(p, "Starting on").fill("2050-01-01");
  await p.locator(".gaps button").first().click();
  await field(p, "Title").fill("Study");
  await click(p, "Save event");
  await click(p, "New event");
  await expect(p.locator(".conflict")).toContainText("Study");
  await field(p, "Title").fill("Another");
  await click(p, "Save event");
  await expect(p.locator(".slot")).toHaveCount(2);
});
test("finite recurrence, calendar layouts and duplicate", async ({
  page: p,
}) => {
  await click(p, "Clear sample events");
  await click(p, "New event");
  await field(p, "Title").fill("Lab");
  await field(p, "Date").fill("2027-01-04");
  await p.locator("select[name=repeat]").selectOption("Daily");
  await field(p, "Repeat through (optional)").fill("2027-01-06");
  await click(p, "Save event");
  await field(p, "Calendar view").selectOption("Work week");
  await expect(p.locator(".column")).toHaveCount(5);
  await expect(p.locator(".slot")).toHaveCount(3);
  await field(p, "Calendar view").selectOption("3 days");
  await expect(p.locator(".column")).toHaveCount(3);
  await p.locator(".slot").first().click();
  await field(p, "Title").fill("New lab");
  await click(p, "Save as copy");
  await expect(p.locator(".slot")).toHaveCount(4);
});
const passphrase = "a synthetic diary sample";
async function createJournal(p) {
  await click(p, "Journal");
  await field(p, "Password").fill(passphrase);
  await field(p, "Confirm password").fill(passphrase);
  await click(p, "Create journal");
  await expect(field(p, "Diary entry")).toBeVisible();
}
test("encrypted metadata, template, private search and undo delete", async ({
  page: p,
}) => {
  await createJournal(p);
  await field(p, "Entry title").fill("ConfidentialExample091");
  await field(p, "Tags").fill("redwood091, trail");
  await field(p, "Mood").selectOption("Great");
  await click(p, "Favorite entry");
  await click(p, "Entry templates");
  await click(p, "Evening reflection");
  await expect(field(p, "Diary entry")).toHaveValue(/## A moment/);
  await expect(p.getByRole("status")).toContainText("Saved");
  const local = await p.evaluate(() => JSON.stringify(localStorage));
  expect(local).not.toContain("ConfidentialExample091");
  expect(local).not.toContain("redwood091");
  await click(p, "Lock journal");
  await expect(p.getByText("ConfidentialExample091")).toHaveCount(0);
  await field(p, "Password").fill(passphrase);
  await click(p, "Unlock journal");
  await field(p, "Search private entries").fill("#redwood091");
  await expect(p.locator(".entryList button")).toHaveCount(1);
  await click(p, "Favorite entries");
  await expect(p.locator(".entryList button")).toHaveCount(1);
  await click(p, "Previous entry day");
  await expect(field(p, "Entry title")).toHaveValue("");
  await p.locator(".entryList button").click();
  await expect(field(p, "Entry title")).toHaveValue("ConfidentialExample091");
  await click(p, "Read");
  await expect(p.locator(".readPage h2")).toHaveCount(3);
  await click(p, "Delete entry");
  await click(p, "Delete this day");
  await expect(p.locator(".entryList button")).toHaveCount(0);
  await click(p, "Undo deletion");
  await expect(field(p, "Entry title")).toHaveValue("ConfidentialExample091");
});
test("rotate the journal password while preserving entries", async ({
  page: p,
}) => {
  await createJournal(p);
  const replacement = "new synthetic passphrase";
  await field(p, "Diary entry").fill("Rotate my test journal");
  await expect(p.getByRole("status")).toContainText("Saved");
  await click(p, "Change password");
  await field(p, "Current password").fill(passphrase);
  await field(p, "New password").fill(replacement);
  await field(p, "Confirm new password").fill(replacement);
  await click(p, "Save password and lock");
  await field(p, "Password").fill(passphrase);
  await click(p, "Unlock journal");
  await expect(p.getByRole("alert")).toBeVisible();
  await field(p, "Password").fill(replacement);
  await click(p, "Unlock journal");
  await expect(field(p, "Diary entry")).toHaveValue("Rotate my test journal");
});
test("focus mode, markup preview, previous day and escaped text", async ({
  page: p,
}) => {
  await createJournal(p);
  await click(p, "Focus mode");
  await expect(p.locator(".notebook")).toHaveClass(/immersed/);
  await field(p, "Diary entry").fill("**Bold** and <em>safe</em>");
  await click(p, "Read");
  await expect(p.locator(".readPage strong")).toHaveText("Bold");
  await expect(p.locator(".readPage em")).toHaveCount(0);
  await p.keyboard.press("Escape");
  await expect(p.locator(".notebook")).not.toHaveClass(/immersed/);
  await click(p, "Previous entry day");
  await expect(field(p, "Diary entry")).toHaveValue("");
  await click(p, "Next entry day");
  await expect(field(p, "Diary entry")).toHaveValue(
    "**Bold** and <em>safe</em>",
  );
});
async function transaction(
  p,
  label,
  value,
  kind = "Expense",
  category = "Food",
) {
  await click(p, "New transaction");
  const dialog = p.getByRole("dialog");
  await field(dialog, "Description").fill(label);
  await click(dialog, kind);
  await field(dialog, "Amount in INR").fill(value);
  await field(dialog, "Category").fill(category);
  await click(dialog, "Save transaction");
}
test("budget, income, refunds, filters and persistence", async ({
  page: p,
}) => {
  await click(p, "Expenses");
  await click(p, "Set budget");
  await field(p, "Budget in INR").fill("1000");
  await click(p, "Save budget");
  await transaction(p, "Food purchase", "100");
  await transaction(p, "Food refund", "30", "Refund");
  await transaction(p, "Wages", "2500", "Income", "Salary");
  await transaction(p, "Cab", "230", "Expense", "Transport");
  await expect(p.locator(".spending h2")).toHaveText("₹300.00");
  await expect(p.locator(".budget h2")).toHaveText("₹700.00");
  await expect(p.locator("output")).toHaveText("₹300.00");
  await field(p, "Category").selectOption("Food");
  await expect(p.locator(".spending h2")).toHaveText("₹70.00");
  await expect(p.locator(".budget h2")).toHaveText("₹700.00");
  await p.reload();
  await click(p, "Expenses");
  await expect(p.locator(".budget h2")).toHaveText("₹700.00");
  await click(p, "Trends");
  await expect(p.locator(".bars button")).toHaveCount(6);
  await expect(p.locator(".totals .line").last()).toContainText("₹2,500.00");
});
test("bulk category, duplicate, removal, undo and redo", async ({
  page: p,
}) => {
  await click(p, "Expenses");
  await transaction(p, "Book", "45");
  await transaction(p, "Pen", "20");
  await field(p, "Select all visible").check();
  await click(p, "Categorize");
  await field(p, "New category").fill("Education");
  await click(p, "Apply category");
  await expect(field(p, "category 2")).toHaveValue("Education");
  await field(p, "Select row 2").check();
  await click(p, "Duplicate");
  await expect(p.locator("tbody tr")).toHaveCount(3);
  await field(p, "Select all visible").check();
  await click(p, "Delete selected");
  await click(p, "Confirm removal");
  await expect(p.locator("tbody tr")).toHaveCount(0);
  await click(p, "Undo edit");
  await expect(p.locator("tbody tr")).toHaveCount(3);
  await click(p, "Undo edit");
  await expect(p.locator("tbody tr")).toHaveCount(2);
  await click(p, "Redo edit");
  await expect(p.locator("tbody tr")).toHaveCount(3);
});
test("CSV imports and warns before duplicates, export respects visible rows", async ({
  page: p,
}) => {
  await click(p, "Expenses");
  const file = {
    name: "test.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      'Date,Description,Category,Payment,Amount,Kind\n2026-06-01,"Lunch, one",Food,Cash,120.20,Expense\n2026-07-03,Trip,Travel,Cash,500,Expense',
    ),
  };
  const upload = p.locator("input[type=file]");
  p.once("dialog", (d) => d.accept());
  await upload.setInputFiles(file);
  await expect(p.locator("tbody tr")).toHaveCount(2);
  const wait = p.waitForEvent("dialog");
  const retry = upload.setInputFiles(file);
  const dialog = await wait;
  expect(dialog.message()).toContain("2 possible duplicate");
  await dialog.dismiss();
  await retry;
  await field(p, "Search transactions").fill("Lunch");
  const pending = p.waitForEvent("download");
  await click(p, "CSV");
  const text = await readFile(await (await pending).path(), "utf8");
  expect(text).toContain('"Lunch, one"');
  expect(text).not.toContain("Trip");
});
test("day plan suggests a free block, then displays it in the itinerary", async ({
  page: p,
}) => {
  await click(p, "Clear sample events");
  await click(p, "Quick add");
  await field(p, "Event, date and time").fill(
    "Class 2050-05-20 at 9am for 90 min",
  );
  await click(p, "Review event");
  await click(p, "Save event");
  await field(p, "Calendar view").selectOption("Day");
  await expect(p.locator(".dayPlan .summaryTile b")).toHaveText("1h 30m");
  await p.locator(".suggestion").click();
  await expect(field(p, "Starts")).toHaveValue("10:30");
  await expect(field(p, "Ends")).toHaveValue("11:00");
  await field(p, "Title").fill("Quiet time");
  await click(p, "Save event");
  await expect(p.locator(".itinerary")).toHaveCount(2);
  await expect(p.locator(".dayPlan .summaryTile b")).toHaveText("2h");
});
