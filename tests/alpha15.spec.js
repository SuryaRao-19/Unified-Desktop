import { test, expect } from "@playwright/test";
const btn = (p, name) => p.getByRole("button", { name, exact: true });
const click = (p, name) => btn(p, name).first().click();
const field = (p, name) => p.getByLabel(name, { exact: true });
const state = (p) =>
  p.evaluate(() => JSON.parse(localStorage.getItem("unified-v2")));
const set = (p, name, value) =>
  p.getByRole("combobox", { name, exact: true }).selectOption(value);
test.beforeEach(async ({ page: p }) => {
  p.on("pageerror", (e) => {
    throw e;
  });
  await p.clock.install();
  await p.goto("/");
  await expect(p.locator("h1")).toHaveText("Dashboard");
});
async function capture(p, title, body = "") {
  await p.keyboard.press("Control+Shift+N");
  await field(p, "Note title").fill(title);
  await field(p, "Note tags").fill("Art, planning");
  await field(p, "Quick capture").fill(body);
  await click(p, "Save and open");
  await expect(field(p, "Note body")).toHaveValue(body);
}
test("Quick capture, dashboard pin, autosave, preview and tasks", async ({
  page: p,
}) => {
  await capture(p, "Design meeting", "## Agenda");
  await field(p, "Note body").fill(
    "## Agenda\n- [ ] Plan show\n- [ ] Call artist",
  );
  await click(p, "Pin note");
  await p.reload();
  await click(p, "Design meeting");
  await click(p, "Preview");
  await expect(p.locator(".noteReading h2")).toHaveText("Agenda");
  await click(p, "To tasks (2)");
  await field(p, "Task project").fill("Gallery");
  await field(p, "Also add to focus queue").check();
  await click(p, "Create 2 tasks");
  const d = await state(p);
  expect(d.studio.queue).toEqual(d.tasks.slice(0, 2).map((t) => t.id));
  expect(d.tasks.filter((t) => t.project === "Gallery")).toHaveLength(2);
  expect(d.notes[0].body).toContain("[→] Plan show");
});
test("Note links, tags, edit while filtered and purge", async ({ page: p }) => {
  await capture(p, "First");
  await capture(p, "Second");
  await click(p, "Link note");
  await p.locator("dialog .atlasRow").first().click();
  await expect(p.locator(".noteLinks")).toContainText("First");
  await field(p, "Search notes").fill("#art Second");
  await click(p, "Edit note details");
  await field(p, "Note tags").fill("Other");
  await click(p, "Save details");
  await expect(p.locator(".notePaper>h2")).toHaveText("Second");
  await p.locator(".deskCards button").filter({ hasText: "First" }).click();
  await expect(p.locator(".noteLinks")).toContainText("Second");
  await click(p, "Move note to trash");
  await click(p, "Trash");
  await click(p, "Restore note");
  await click(p, "All");
  await p.locator(".deskCards button").filter({ hasText: "First" }).click();
  await click(p, "Move note to trash");
  await click(p, "Trash");
  p.once("dialog", (d) => d.accept());
  await click(p, "Delete forever");
  expect((await state(p)).notes.map((n) => n.links)).toEqual([[]]);
});
test("Import inert Markdown, preview text and download", async ({
  page: p,
}) => {
  await click(p, "Notes desk");
  const body = "<img src=x onerror=alert(1)>\n> Example";
  await field(p, "Note file").setInputFiles({
    name: "Example.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(body),
  });
  await click(p, "Save and open");
  await click(p, "Preview");
  await expect(p.locator(".noteReading img")).toHaveCount(0);
  await expect(p.locator(".noteReading")).toContainText("<img");
  const download = p.waitForEvent("download");
  await click(p, "Export Markdown");
  expect((await download).suggestedFilename()).toMatch(/Example.md/i);
});
test("Focus queue, scenes, target and immersion persist across navigation", async ({
  page: p,
}) => {
  await click(p, "Focus studio");
  await click(p, "Choose tasks");
  await p.locator("dialog input[type=checkbox]").first().check();
  await p.locator("dialog input[type=checkbox]").nth(1).check();
  await click(p, "Add selected (2)");
  const orig = (await state(p)).studio.queue;
  await p
    .getByRole("button", { name: /^Move down / })
    .first()
    .click();
  await click(p, "Scene Lake");
  await click(p, "Daily target");
  await field(p, "Minutes per day").fill("120");
  await click(p, "Save target");
  await click(p, "Immerse");
  await p.keyboard.press("Escape");
  await click(p, "Dashboard");
  await click(p, "Focus studio");
  expect((await state(p)).studio).toMatchObject({
    queue: orig.reverse(),
    scene: "Lake",
    goal: 120,
  });
  await expect(p.locator(".queueTask")).toHaveCount(2);
});
test("Work, break, resume, final round, history export and detail clearing", async ({
  page: p,
}) => {
  await click(p, "Focus studio");
  await click(p, "Custom routine");
  for (const [k, v] of Object.entries({
    "Routine name": "Test",
    "Work minutes": "1",
    "Break minutes": "1",
    Rounds: "2",
  }))
    await field(p, k).fill(v);
  await click(p, "Save routine");
  await click(p, "Start focus");
  await p.clock.fastForward(61000);
  await click(p, "Start break");
  await p.clock.fastForward(61000);
  await click(p, "Start round");
  await p.clock.fastForward(5000);
  await click(p, "Pause");
  await p.clock.fastForward(65000);
  expect((await state(p)).focusRecords).toHaveLength(1);
  await click(p, "Resume");
  await p.clock.fastForward(61000);
  await click(p, "History");
  await expect(p.locator(".studioHistory")).toContainText(
    "2 recorded sessions",
  );
  const download = p.waitForEvent("download");
  await click(p, "Export totals");
  expect((await download).suggestedFilename()).toMatch(/\.csv$/);
  const d = await state(p);
  expect(d.focus).toBeNull();
  expect(Object.values(d.focusLog)).toContain(2);
  p.once("dialog", (d) => d.accept());
  await click(p, "Clear all details");
  expect((await state(p)).focusRecords).toEqual([]);
  expect((await state(p)).focusLog).toEqual(d.focusLog);
});
test("Dashboard capture and keyboard formatting without leaking trash into search", async ({
  page: p,
}) => {
  await click(p, "New note");
  await field(p, "Note title").fill("Sample formatting");
  await field(p, "Quick capture").fill("Lantern");
  await click(p, "Save and open");
  await field(p, "Note body").selectText();
  await field(p, "Note body").press("Control+b");
  await expect(field(p, "Note body")).toHaveValue("**Lantern**");
  await field(p, "Note body").press("Control+Enter");
  await expect(p.locator(".noteReading strong")).toHaveText("Lantern");
  await click(p, "Move note to trash");
  await p.keyboard.press("Control+k");
  await click(p, "Notes");
  await expect(p.locator("dialog")).not.toContainText("Sample formatting");
});
test("Skip breaks, end routine and preserve last choice", async ({
  page: p,
}) => {
  await click(p, "Focus studio");
  await p.locator(".routineGrid button").filter({ hasText: "Sprint" }).click();
  await click(p, "Start focus");
  await p.clock.fastForward(901000);
  await click(p, "Skip break");
  expect((await state(p)).focus.cycle).toMatchObject({
    round: 2,
    break: false,
  });
  p.once("dialog", (d) => d.accept());
  await click(p, "End routine");
  await click(p, "Dashboard");
  await click(p, "Focus studio");
  await expect(
    p.locator(".routineGrid button[aria-pressed=true]"),
  ).toContainText("Sprint");
  expect((await state(p)).focusRecords).toHaveLength(1);
});
test("A full shelf preserves spacing between titles, snippets and dates", async ({
  page: p,
}) => {
  await capture(
    p,
    "Field notes",
    "Light and shadow across a changing landscape. ".repeat(4),
  );
  for (let i = 0; i < 8; i++) await click(p, "Duplicate note");
  const cards = p.locator(".deskCards button");
  await expect(cards).toHaveCount(9);
  expect(
    await cards.evaluateAll((items) =>
      items.every((item) => {
        const [title, text, date] = Array.from(item.children, (child) =>
          child.getBoundingClientRect(),
        );
        return title.bottom <= text.top && text.bottom <= date.top;
      }),
    ),
  ).toBe(true);
});
