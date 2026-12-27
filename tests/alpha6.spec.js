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
test("confirming a bill advances its schedule and undo reverses both changes", async ({
  page: p,
}) => {
  await click(p, "Expenses");
  await click(p, "Bills");
  await click(p, "New bill");
  await field(p, "Bill name").fill("Rent");
  await field(p, "Amount in INR").fill("1200.50");
  await field(p, "Next due date").fill("2024-01-31");
  await click(p, "Save bill");
  expect((await state(p)).rows).toHaveLength(0);
  await click(p, "Mark paid");
  await click(p, "Record payment");
  await click(p, "Close");
  expect((await state(p)).bills[0].due).toBe("2024-02-29");
  await click(p, "Undo edit");
  expect((await state(p)).rows).toHaveLength(0);
  expect((await state(p)).bills[0].due).toBe("2024-01-31");
  await click(p, "Redo edit");
  await click(p, "Insights");
  await expect(p.locator(".reportHero")).toContainText("1,200.50");
  await click(p, "Close");
  await p.reload();
  await expect(p.locator(".homeExpenses")).toContainText("Review bills");
  await p.getByText("Review bills", { exact: false }).click();
  await expect(p.locator(".billItem")).toContainText("Rent");
});
test("card layout persists", async ({ page: p }) => {
  await click(p, "Customize");
  await field(p, "Compact layout").check();
  await click(p, "Move Tasks up");
  await click(p, "Move Expenses up");
  await click(p, "Save dashboard");
  await p.reload();
  await expect(p.locator(".condensed .homeGrid section").first()).toHaveClass(
    /homeTasks/,
  );
  await expect(p.locator(".miniGrid section").first()).toHaveClass(
    /homeExpenses/,
  );
});
test("file refresh requires review and undo restores the previous event", async ({
  page: p,
}) => {
  await click(p, "Calendar");
  const file = async (title) =>
    field(p, "Calendar file").setInputFiles({
      name: "calendar.ics",
      mimeType: "text/calendar",
      buffer: Buffer.from(
        "BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:demo-a6\nSUMMARY:" +
          title +
          "\nDTSTART:20271221T101500\nDTEND:20271221T111500\nEND:VEVENT\nEND:VCALENDAR",
      ),
    });
  await click(p, "Import calendar");
  await file("Checkup");
  await click(p, "Import selected (1)");
  await click(p, "Import calendar");
  await file("Checkup");
  await expect(p.getByRole("dialog")).toContainText("1 duplicates");
  await file("Updated visit");
  await expect(btn(p, "Import selected (0)")).toBeDisabled();
  await p.getByRole("dialog").getByRole("checkbox").check();
  await click(p, "Import selected (1)");
  expect((await state(p)).events.at(-1).title).toBe("Updated visit");
  await click(p, "Undo");
  expect((await state(p)).events.at(-1).title).toBe("Checkup");
});
