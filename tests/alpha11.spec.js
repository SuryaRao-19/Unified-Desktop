import { test, expect } from "@playwright/test";
const pw = "synthetic profile testing";
function controls(page) {
  const field = (name) => page.getByLabel(name, { exact: true }),
    click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
  const saved = () =>
    expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  async function create() {
    await click("Journal");
    await field("Password").fill(pw);
    await field("Confirm password").fill(pw);
    await click("Create journal");
    await field("Diary entry").fill("Unlisted keepsake");
    await saved();
  }
  return { field, click, create, saved };
}
test.beforeEach(async ({ page }) => {
  await page.goto("/");
});
test("account creation and transfer persist", async ({ page }) => {
  const { click, field } = controls(page);
  await click("Expenses");
  await click("Accounts");
  for (const name of ["UPI", "Pocket"]) {
    await click("Add account");
    await field("Name").fill(name);
    await field("Opening balance in INR").fill("500");
    await click("Save account");
  }
  await click("Transfer");
  await field("Transfer amount").fill("200");
  await click("Save transfer");
  await page.reload();
  await click("Expenses");
  await click("Accounts");
  await expect(page.locator(".assetColumns")).toContainText("700.00");
  await expect(page.locator(".assetColumns")).toContainText("300.00");
});
test("workbook sheets, keyboard cancel and calculated values", async ({
  page,
}) => {
  const { click, field } = controls(page);
  await click("Expenses");
  await click("Workbooks");
  await click("New workbook");
  await field("Name").fill("Budget");
  await click("Create");
  for (const [k, v] of [
    ["A1", "123"],
    ["A2", "98"],
    ["A3", "=SUM(A1:A2)"],
  ]) {
    await page.locator('[data-cell="' + k + '"]').click();
    await field("Cell formula").fill(v);
    await field("Cell formula").press("Enter");
  }
  await field("Cell formula").fill("777");
  await field("Cell formula").press("Escape");
  await click("New sheet");
  await field("Name").fill("Next month");
  await click("Create");
  await click("Sheet 1");
  await expect(page.locator('[data-cell="A3"]')).toContainText("221");
  const dl = page.waitForEvent("download");
  await click("Export values");
  expect((await dl).suggestedFilename()).toBe("Budget.xlsx");
});
test("statement preview validates before committing", async ({ page }) => {
  const { click, field } = controls(page);
  await click("Expenses");
  await click("Statement");
  await field("Statement CSV").setInputFiles({
    name: "test.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("Date,Description,Amount\n2026-04-01,Books,-25"),
  });
  await expect(page.locator("dialog")).toContainText("Books");
  await click("Append all rows");
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("unified-v2")).rows.at(-1).amount,
      ),
    )
    .toBe(2500);
});
test("offline receipt suggests amount and split appears under accounts", async ({
  page,
}) => {
  const { click, field } = controls(page);
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 760;
    canvas.height = 165;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 760, 165);
    ctx.fillStyle = "black";
    ctx.font = "54px sans-serif";
    ctx.fillText("TOTAL 123.45", 100, 100);
    return canvas.toDataURL().split(",")[1];
  });
  await click("Expenses");
  await click("Add row");
  await click("Receipt and split 1");
  await field("Receipt image").setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await click("Scan locally");
  await click("Use scanned total 123.45");
  await field("Split expense").check();
  await field("Shared with").fill("Friend");
  await field("Owed to you").fill("20");
  await click("Save details");
  await click("Accounts");
  await expect(page.locator(".assetColumns")).toContainText("Friend");
});
test("new journal entry and notebook preserve same-day entries after lock", async ({
  page,
}) => {
  const { click, field, create, saved } = controls(page);
  await create();
  await click("New entry");
  await page.locator("dialog").getByLabel("Notebook").fill("Travel notes");
  await field("Title (optional)").fill("Trip");
  await click("Start writing");
  await field("Diary entry").fill("A summer walk");
  await saved();
  await page.keyboard.press("Control+Shift+L");
  await field("Password").fill(pw);
  await click("Unlock journal");
  await expect(field("Diary entry")).toHaveValue("Unlisted keepsake");
  await field("Entries on this date").selectOption({ label: "Trip" });
  await expect(field("Diary entry")).toHaveValue("A summer walk");
  await click("Year in review");
  await expect(page.locator(".yearStory")).toContainText("2");
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "Travel notes",
  );
});
test("rich editing and attachments stay encrypted", async ({ page }) => {
  const { click, field, create, saved } = controls(page);
  await create();
  await click("Rich text");
  await field("Rich journal text").fill("Private memory");
  await click("Plain text");
  await expect(field("Diary entry")).toHaveValue("Private memory");
  await click("Private attachments");
  await field("Attach private file").setInputFiles({
    name: "secretpaper.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.7"),
  });
  await expect(page.locator("dialog")).toContainText("secretpaper.pdf");
  await click("Close");
  await saved();
  await click("Lock journal");
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(
    /Private memory|secretpaper/,
  );
  await field("Password").fill(pw);
  await click("Unlock journal");
  await click("Private attachments");
  await expect(page.locator("dialog")).toContainText("secretpaper.pdf");
});
test("recovery returns to locked state with new password", async ({ page }) => {
  const { click, field, create } = controls(page);
  await create();
  await click("Recovery key");
  await field("Current password").fill(pw);
  await click("Generate recovery key");
  const code = await page.locator(".recoveryText").innerText();
  await click("I stored my recovery key");
  await click("Lock journal");
  await click("Use recovery key");
  await field("Recovery code").fill(code);
  await field("New password").fill(pw + " updated");
  await field("Confirm new password").fill(pw + " updated");
  await click("Reset journal password");
  await expect(page.locator("dialog")).toHaveCount(0);
  await field("Password").fill(pw + " updated");
  await click("Unlock journal");
  await expect(field("Diary entry")).toHaveValue("Unlisted keepsake");
});
