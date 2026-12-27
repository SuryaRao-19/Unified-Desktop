const { _electron: electron, expect } = require("@playwright/test");
const { mkdtempSync } = require("node:fs");
const path = require("node:path");
const { tmpdir } = require("node:os");

async function upgrade() {
  const oldPath = process.argv[2];
  if (!oldPath)
    throw Error(
      "Pass the path to the extracted Alpha 13 resources/app directory.",
    );
  const profile = mkdtempSync(path.join(tmpdir(), "unified-upgrade-"));
  const pw = "Sample migration phrase only";
  for (const stage of ["old", "upgrade", "restart"]) {
    const root =
      stage === "old"
        ? path.resolve(oldPath)
        : path.resolve(process.argv[3] || ".");
    const app = await electron.launch({
      args: [root],
      env: { ...process.env, UNIFIED_TEST_PROFILE: profile },
      timeout: 15000,
    });
    try {
      const p = await app.firstWindow();
      p.setDefaultTimeout(5500);
      const click = (name) =>
        p.getByRole("button", { name, exact: true }).click();
      const input = (name) => p.getByLabel(name, { exact: true });
      await click("Calendar");
      if (stage === "old") {
        await click("Clear sample events");
        await click("New event");
        await input("Title").fill("Migration check");
        await click("Save event");
      } else await expect(p.locator(".slot")).toContainText("Migration check");
      if (stage !== "old") {
        if (stage === "upgrade") {
          await p.locator(".slot").first().click({ button: "right" });
          await click("Save as template");
          await click("Dismiss");
          await click("Calendar display");
          await p
            .getByRole("combobox", { name: "Hour height" })
            .selectOption("90");
          await click("Apply display");
          await click("Settings");
          await click("Sage");
          await click("Calendar");
        }
        await expect(p.locator(".timeline")).toHaveCSS("height", "2160px");
        await click("Event templates");
        await expect(p.locator(".templateList")).toContainText(
          "Migration check",
        );
        await click("Close");
        await click("Settings");
        await expect(p.getByRole("button", { name: "Sage" })).toHaveAttribute(
          "aria-pressed",
          "true",
        );
      }
      await click("Expenses");
      if (stage === "old") {
        await click("Add row");
        await input("label 1").fill("Legacy expense");
        await input("amount 1").fill("450.50");
        await input("amount 1").blur();
        await expect(p.locator(".stats h2").first()).toHaveText("₹450.50");
        await click("Bills");
        await click("New bill");
        await input("Bill name").fill("Test membership");
        await input("Amount in INR").fill("65");
        await click("Save bill");
        await click("Close");
      } else {
        await expect(input("kind 1")).toHaveValue("Expense");
        await expect(input("label 1")).toHaveValue("Legacy expense");
        await expect(input("amount 1")).toHaveValue("450.50");
        if (stage === "upgrade") {
          await click("Set budget");
          await input("Budget in INR").fill("1500");
          await click("Save budget");
          await click("Category limits");
          await click("Add limit");
          await input("Budget category").fill("Other");
          await input("Limit in INR").fill("500");
          await click("Save limit");
          await click("Close");
        }
        await expect(p.locator(".budget h2")).toHaveText("₹1,049.50");
        await click("Category limits");
        await expect(p.locator(".capItem")).toContainText("Other");
        await click("Close");
        await click("Bills");
        await expect(p.locator(".billItem")).toContainText("Test membership");
        await click("Close");
      }
      await click("Workbooks");
      if (stage === "old") {
        await click("New workbook");
        await input("Name").fill("Existing workbook");
        await click("Create");
        await input("Cell formula").fill("=SUM(B1:B2)");
        await input("Cell formula").press("Enter");
      }
      await expect(input("Cell formula")).toHaveValue("=SUM(B1:B2)");
      await click("Accounts");
      if (stage === "old") {
        await click("Add account");
        await input("Name").fill("Cash");
        await input("Opening balance in INR").fill("12500");
        await click("Save account");
      }
      await expect(p.locator(".assetColumns")).toContainText("Cash");
      await click("WatchVault");
      if (stage === "old") await click("Load sample library");
      await expect(p.locator(".media article")).toHaveCount(6);
      if (stage !== "old") {
        if (stage === "upgrade") await click("Log S1 · E5");
        await expect(p.locator(".heroInfo")).toContainText("S2 · E1");
        await click("Watch history");
        await expect(p.locator(".logItem")).toHaveCount(1);
        await click("Close");
        await click("Tasks");
        if (stage === "upgrade") {
          await expect(p.locator(".taskRow")).toHaveCount(5);
          await input("Quick task").fill("Check new workspace");
          await input("Quick task").press("Enter");
          await click("Board view");
        }
        await expect(p.locator(".taskBoard")).toContainText(
          "Check new workspace",
        );
      }
      if (stage !== "old") {
        await click("Habits");
        if (stage === "upgrade") {
          await click("Read a chapter");
          await click("Save habit");
          await click("Complete Read a chapter");
        }
        await expect(p.locator(".habitToday")).toContainText("1 of 1");
        await click("Week planner");
        await expect(p.locator(".weekBox")).toContainText(
          "Check new workspace",
        );
      }
      if (stage !== "old") {
        await click("Projects");
        await click("Open project Studio");
        if (stage === "upgrade") {
          await click("Pin project");
          await click("New milestone");
          await input("Milestone name").fill("Review launch plan");
          await click("Save milestone");
        }
        await expect(input("Milestone Review launch plan")).toBeVisible();
        await click("Weekly review");
        if (stage === "upgrade") {
          await click("Weekly goals");
          await input("Focus minutes").fill("90");
          await click("Save goals");
        }
        await expect(p.locator(".goalBands")).toContainText("1h 30m");
        await click("Dashboard");
        await expect(p.locator(".projectPins")).toContainText("Studio");
      }
      await click("Journal");
      await input("Password").fill(pw);
      if (stage === "old") {
        await input("Confirm password").fill(pw);
        await click("Create journal");
        await input("Diary entry").fill("Legacy test journal 028");
        await expect(p.getByRole("status")).toContainText("Saved");
      } else {
        await click("Unlock journal");
        await expect(input("Diary entry")).toHaveValue(
          "Legacy test journal 028",
        );
        if (stage === "upgrade") {
          await input("Entry title").fill("Title after upgrade");
          await expect(p.getByRole("status")).toContainText("Saved");
          await click("New entry");
          await input("Title (optional)").fill("A second note");
          await click("Start writing");
          await input("Diary entry").fill("Private note after upgrade");
          await expect(p.getByRole("status")).toContainText("Saved");
        } else {
          await expect(input("Entry title")).toHaveValue("Title after upgrade");
          await input("Entries on this date").selectOption({
            label: "A second note",
          });
          await expect(input("Diary entry")).toHaveValue(
            "Private note after upgrade",
          );
          await click("Private insights");
          await expect(p.locator(".reflectionResults")).toContainText(
            "Title after upgrade",
          );
          await click("Lock now");
          await expect(input("Password")).toBeVisible();
        }
      }
      if (stage !== "old") {
        await click("Notes desk");
        if (stage === "upgrade") {
          await click("New note");
          await input("Note title").fill("New local note");
          await input("Quick capture").fill("Alpha 15 persisted");
          await click("Save and open");
        }
        await expect(input("Note body")).toHaveValue("Alpha 15 persisted");
        await click("Focus studio");
        if (stage === "upgrade") {
          await click("Scene Harbor");
          await click("Daily target");
          await input("Minutes per day").fill("128");
          await click("Save target");
        }
        await expect(
          p.getByRole("button", { name: "Scene Harbor" }),
        ).toHaveAttribute("aria-pressed", "true");
        await click("Daily target");
        await expect(input("Minutes per day")).toHaveValue("128");
        await p.keyboard.press("Escape");
      }
      const data = await p.evaluate(
        () => window.unified.read() + JSON.stringify(localStorage),
      );
      expect(data).not.toContain("Legacy test journal 028");
      expect(data).not.toContain("Title after upgrade");
      expect(data).not.toContain("Private note after upgrade");
      console.log(stage, "passed");
    } finally {
      await app.close();
    }
  }
}
upgrade().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
