import React, { useState, useEffect, useRef } from "react";
import { Modal } from "./ui";
import { exportWorkspace, importWorkspace, rotateVault } from "./crypto";
import { key, validate } from "./model";

export function Transfer({ archive, data, journal, close, replace }) {
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [preview, show] = useState(null);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const title = archive
    ? "Import encrypted workspace"
    : journal
      ? "Protect a journal copy"
      : "Download encrypted workspace";
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget),
      password = form.get("pass");
    if (!archive && password !== form.get("repeat"))
      return fail("Passwords must match.");
    if (journal && password === form.get("current"))
      return fail("Use a different password for the copy.");
    wait(true);
    fail("");
    try {
      if (archive) {
        const next = validate(await importWorkspace(archive, password));
        if (active.current) show(next);
        return;
      }
      const record = journal
        ? await rotateVault(journal, form.get("current"), password)
        : await exportWorkspace(data, password);
      if (!active.current) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(record)], { type: "application/json" }),
      );
      a.download =
        (journal ? "Journal" : "Workspace") +
        "-encrypted-" +
        key(new Date()) +
        ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      close();
    } catch {
      fail(
        "Verification failed. Check your password and file. Your local data is unchanged.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <Modal title={title} close={close}>
      {preview ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (replace(preview)) close();
          }}
        >
          <p>
            Verified backup. Restoring replaces your current workspace. The
            private journal stays unchanged.
          </p>
          {Object.entries({
            Events: "events",
            Tasks: "tasks",
            Notes: "notes",
            Transactions: "rows",
            Titles: "titles",
            Projects: "projects",
          }).map(([label, k]) => (
            <div className="line" key={k}>
              {label}
              <div className="spacer" />
              {data[k]?.length || 0} → {preview[k]?.length || 0}
            </div>
          ))}
          <footer>
            <button type="button" onClick={close}>
              Cancel
            </button>
            <button className="primary">Replace workspace</button>
          </footer>
        </form>
      ) : (
        <form onSubmit={submit}>
          <p>
            {archive
              ? "Enter the file password to preview its contents before restoring."
              : journal
                ? "Create an independently encrypted copy. Restore diary will use this new password. The current journal and recovery key stay unchanged. Your recovery key cannot open this copy."
                : "Includes the full workspace except the private journal. Store this password safely. It cannot be recovered."}
          </p>
          {journal && (
            <label>
              Current journal password
              <input
                type="password"
                name="current"
                autoComplete="current-password"
                required
              />
            </label>
          )}
          <label>
            File password
            <input
              required
              type="password"
              name="pass"
              minLength={12}
              autoComplete={archive ? "current-password" : "new-password"}
              placeholder="At least 12 characters"
            />
          </label>
          {!archive && (
            <label>
              Repeat file password
              <input
                type="password"
                required
                name="repeat"
                autoComplete="new-password"
              />
            </label>
          )}
          {error && <strong role="alert">{error}</strong>}
          <footer>
            <button disabled={busy} className="primary">
              {busy
                ? "Verifying…"
                : archive
                  ? "Preview backup"
                  : "Encrypt and download"}
            </button>
          </footer>
        </form>
      )}
    </Modal>
  );
}
