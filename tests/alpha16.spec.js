import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
const pass = "Sample file phrase 816",
  old = "Original diary phrase 514";
const click = (p, name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const field = (p, name) => p.getByLabel(name, { exact: true });
async function download(p) {
  await field(p, "File password").fill(pass);
  await field(p, "Repeat file password").fill(pass);
  const waiting = p.waitForEvent("download");
  await click(p, "Encrypt and download");
  return (await waiting).path();
}
test("New palettes and encrypted workspace restore with preview", async ({
  page: p,
}) => {
  await p.goto("/");
  await click(p, "Settings");
  for (const name of [
    "Lavender",
    "Lagoon",
    "Citrus",
    "Pine",
    "Espresso",
    "Nebula",
  ])
    await click(p, name);
  await click(p, "Encrypted export");
  const path = await download(p);
  expect(await readFile(path, "utf8")).not.toContain("Nebula");
  await click(p, "Porcelain");
  await p.locator("#workspaceFile").setInputFiles(path);
  await field(p, "File password").fill(old);
  await click(p, "Preview backup");
  await expect(p.getByRole("alert")).toBeVisible();
  await field(p, "File password").fill(pass);
  await click(p, "Preview backup");
  await expect(p.locator(".app")).not.toHaveClass(/dark/);
  await click(p, "Replace workspace");
  await expect(p.locator(".app")).toHaveClass(/dark/);
  await p.reload();
  await expect(p.locator(".app")).toHaveClass(/dark/);
});
test("Journal copy uses independent credentials and keeps original intact", async ({
  page: p,
}) => {
  await p.goto("/");
  await click(p, "Journal");
  await field(p, "Password").fill(old);
  await field(p, "Confirm password").fill(old);
  await click(p, "Create journal");
  await field(p, "Diary entry").fill("Synthetic hidden memory");
  await expect(p.getByRole("status")).toContainText("Saved");
  await click(p, "Lock journal");
  const record = () =>
    p.evaluate(() => localStorage.getItem("unified-journal-1"));
  const before = await record();
  await click(p, "Protect a journal copy");
  await field(p, "Current journal password").fill(old);
  const path = await download(p);
  expect(await record()).toBe(before);
  expect(await readFile(path, "utf8")).not.toContain("Synthetic hidden memory");
  await p.locator("input[type=file]").setInputFiles(path);
  await field(p, "Password").fill(old);
  await click(p, "Verify and restore");
  await expect(p.getByRole("alert")).toBeVisible();
  expect(await record()).toBe(before);
  await field(p, "Password").fill(pass);
  p.once("dialog", (d) => d.accept());
  await click(p, "Verify and restore");
  await expect(field(p, "Diary entry")).toHaveValue("Synthetic hidden memory");
});
