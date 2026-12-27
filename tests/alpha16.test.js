import test from "node:test";
import assert from "node:assert/strict";
import {
  exportWorkspace,
  importWorkspace,
  createVault,
  openVault,
  verifiedSeal,
} from "../src/crypto.js";
const password = "Sample synthetic phrase";
test("Workspace archive round-trips, rejects a different password and stays separate from journal imports", async () => {
  const data = { notes: ["Sample workspace memo"] };
  const archive = await exportWorkspace(data, password);
  assert.ok(!JSON.stringify(archive).includes(data.notes[0]));
  assert.deepEqual(await importWorkspace(archive, password), data);
  await assert.rejects(importWorkspace(archive, password + "x"));
  await assert.rejects(openVault(archive, password));
});
test("Verified journal writes preserve old format and use fresh IVs", async () => {
  const { record, key } = await createVault(password);
  const entries = {
    "2026-12-27": { text: "Sample journal entry", mood: "Calm" },
  };
  const a = await verifiedSeal(key, entries),
    b = await verifiedSeal(key, entries);
  assert.notEqual(a.iv, b.iv);
  assert.deepEqual(
    (await openVault({ ...record, ...a }, password)).entries,
    entries,
  );
});
