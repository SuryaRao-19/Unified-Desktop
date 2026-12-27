const { _electron: electron, expect } = require("@playwright/test");
const { mkdtempSync } = require("fs");
const { tmpdir } = require("os");
const path = require("path");
async function run() {
  const env = {
    ...process.env,
    UNIFIED_TEST_PROFILE: mkdtempSync(path.join(tmpdir(), "unified-profile-")),
  };
  for (const first of [true, false]) {
    const app = await electron.launch({ args: ["."], env, timeout: 10000 });
    try {
      const page = await app.firstWindow();
      page.setDefaultTimeout(3500);
      page.on("pageerror", (err) => {
        throw err;
      });
      await expect(page.locator("h1")).toBeVisible();
      await page.getByRole("button", { name: "Settings", exact: true }).click();
      const shortcut = page.getByRole("checkbox", {
        name: /Global quick search/,
      });
      if (first) await shortcut.check();
      else {
        await expect(shortcut).toBeChecked();
        await shortcut.uncheck();
      }
      await expect
        .poll(() =>
          app.evaluate(({ globalShortcut }) =>
            globalShortcut.isRegistered("CommandOrControl+Shift+Space"),
          ),
        )
        .toBe(first);
      await app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()[0].webContents.send("capture-command"),
      );
      await expect(
        page.getByRole("textbox", { name: "Quick search" }),
      ).toBeFocused();
      await page.keyboard.press("Escape");
      await page.locator("nav").getByText("Calendar", { exact: true }).click();
      if (first) {
        await page.getByText("Clear sample events").click();
        await page.getByText("New event").click();
        await page.getByLabel("Title").fill("Desktop test event");
        await page.getByText("Save event").click();
        const popup = app.waitForEvent("window");
        await page.getByText("Widget", { exact: true }).click();
        const widget = await popup;
        await expect(
          widget.getByText("Planner", { exact: true }),
        ).toBeVisible();
        await page.getByText("Timetable", { exact: true }).click();
        await page.getByText("Alerts on").click();
        await expect(widget.getByText("Class alerts · Off")).toBeVisible();
        await app.evaluate(({ BrowserWindow }) =>
          BrowserWindow.getAllWindows()
            .find((w) => !w.isAlwaysOnTop())
            .close(),
        );
        await expect
          .poll(() =>
            app.evaluate(({ BrowserWindow }) =>
              BrowserWindow.getAllWindows()
                .find((w) => !w.isAlwaysOnTop())
                .isVisible(),
            ),
          )
          .toBe(false);
        await widget.getByText("Open app").click();
        await expect
          .poll(() =>
            app.evaluate(({ BrowserWindow }) =>
              BrowserWindow.getAllWindows()
                .find((w) => !w.isAlwaysOnTop())
                .isVisible(),
            ),
          )
          .toBe(true);
        await widget.close();
        await page.getByText("Calendar", { exact: true }).click();
      }
      await expect(
        page.getByText("Desktop test event", { exact: true }),
      ).toBeVisible();
      await page.getByText("Journal", { exact: true }).click();
      await page
        .getByLabel("Password", { exact: true })
        .fill("Desktop synthetic passphrase");
      if (first) {
        await page
          .getByLabel("Confirm password")
          .fill("Desktop synthetic passphrase");
        await page.getByText("Create journal").click();
        await page.getByLabel("Diary entry").fill("Synthetic desktop diary");
        await expect(page.getByRole("status")).toContainText("Saved");
      } else {
        await page.getByText("Unlock journal").click();
        await expect(page.getByLabel("Diary entry")).toHaveValue(
          "Synthetic desktop diary",
        );
      }
      console.log(first ? "SQLite save and widget passed" : "Restart passed");
    } finally {
      await app.close();
    }
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
