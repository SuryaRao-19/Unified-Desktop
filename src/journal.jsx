import { Transfer } from "./transfer";
import { Recovery } from "./privateTools";
import React, { useState, useEffect, useRef } from "react";
import { BookLock, Lock, Download, Upload } from "lucide-react";
import { createVault, openVault } from "./crypto";
import { key } from "./model";
import { Diary } from "./writing";
import { Landscape } from "./landscape";
const store = "unified-journal-1";
function download() {
  const a = document.createElement("a");
  a.download = "Journal-encrypted.json";
  a.href = URL.createObjectURL(
    new Blob([localStorage.getItem(store)], { type: "application/json" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function Journal() {
  const [session, set] = useState(null),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [restore, load] = useState(null);
  const [recover, recovery] = useState(false);
  const [verified, verify] = useState(false);
  const [prompting, prompt] = useState(false);
  const gate =
    window.unified?.consent &&
    localStorage.getItem("journal-consent") === "on" &&
    !restore &&
    !verified;
  let record = restore;
  if (!restore)
    try {
      record = JSON.parse(localStorage.getItem(store));
    } catch {}
  async function consent() {
    prompt(true);
    try {
      if (await window.unified.consent()) {
        verify(true);
        fail("");
      } else
        fail(
          "Windows could not verify you. Try again or use your recovery key.",
        );
    } catch {
      fail("Windows Hello unavailable. Use your recovery key.");
    } finally {
      prompt(false);
    }
  }
  const existing = !!localStorage.getItem(store);
  const setup = !existing && !restore;
  const [copy, protect] = useState(false);
  const epoch = useRef(0);
  function lock() {
    protect(false);
    epoch.current++;
    verify(false);
    recovery(false);
    set(null);
    fail("");
    load(null);
    wait(false);
  }
  useEffect(() => {
    let timer;
    const activity = () => {
      clearTimeout(timer);
      timer = setTimeout(lock, 300000);
    };
    const visibility = () => {
      if (document.hidden) lock();
    };
    const sync = (e) => {
      if (e.key === store) lock();
    };
    const events = {
      keydown: (e) => {
        if (
          (e.ctrlKey || e.metaKey) &&
          e.shiftKey &&
          e.key.toLowerCase() === "l"
        ) {
          e.preventDefault();
          lock();
        } else activity();
      },
      pointerdown: activity,
      mousemove: activity,
      visibilitychange: visibility,
      storage: sync,
      blur: lock,
    };
    for (const [name, fn] of Object.entries(events))
      window.addEventListener(name, fn);
    activity();
    return () => {
      epoch.current++;
      clearTimeout(timer);
      for (const [name, fn] of Object.entries(events))
        window.removeEventListener(name, fn);
    };
  }, []);
  async function unlock(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const pw = form.get("password");
    if (setup && pw !== form.get("confirm"))
      return fail("Passwords do not match.");
    const generation = epoch.current;
    wait(true);
    fail("");
    try {
      const next = setup
        ? await createVault(pw)
        : await openVault(
            restore || JSON.parse(localStorage.getItem(store)),
            pw,
          );
      if (generation !== epoch.current) return;
      if (
        restore &&
        existing &&
        !confirm(
          "Replace all local diary entries with the verified encrypted backup?",
        )
      )
        return;
      if (setup || restore)
        localStorage.setItem(store, JSON.stringify(next.record));
      if (restore || setup) localStorage.removeItem("journal-consent");
      load(null);
      set(next);
    } catch {
      fail(
        "Could not open the journal. Check your password, backup and available storage.",
      );
    } finally {
      wait(false);
    }
  }
  async function file(e) {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (data.version !== 1 || !data.wrapped) throw Error();
      load(data);
      fail("");
    } catch {
      fail("Select an encrypted Unified journal backup.");
    }
  }
  return session ? (
    <Diary session={session} store={store} lock={lock} />
  ) : (
    <section className="content journal">
      <article>
        <div className="lockScene">
          <Landscape />
        </div>
        <div className="lockBadge">
          <BookLock />
        </div>
        <h1>Private journal</h1>
        <p>
          {setup
            ? "Create a password for your encrypted diary. After setup, generate a recovery key to protect against forgetting your password. Save an encrypted backup and keep your password safe."
            : restore
              ? "Unlock this backup before replacing the local journal."
              : "Enter your password to read and write. Your diary locks when this window loses focus or after five minutes of inactivity."}
        </p>
        {gate && existing ? (
          <>
            <button className="primary" disabled={prompting} onClick={consent}>
              {prompting ? "Waiting for Windows…" : "Verify with Windows Hello"}
            </button>
            {error && <strong role="alert">{error}</strong>}
          </>
        ) : (
          <form inert={recover} key={epoch.current} onSubmit={unlock}>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete={setup ? "new-password" : "current-password"}
                required
                minLength="12"
                placeholder="At least 12 characters"
              />
            </label>
            {setup && (
              <label>
                Confirm password
                <input
                  name="confirm"
                  type="password"
                  required
                  autoComplete="new-password"
                />
              </label>
            )}
            {error && <strong role="alert">{error}</strong>}
            <button className="primary" disabled={busy}>
              {busy
                ? "Opening…"
                : setup
                  ? "Create journal"
                  : restore
                    ? "Verify and restore"
                    : "Unlock journal"}
            </button>
          </form>
        )}
        <div className="line wrap">
          {existing && (
            <button onClick={download}>
              <Download />
              Encrypted backup
            </button>
          )}
          {restore ? (
            <button onClick={() => load(null)}>Cancel restore</button>
          ) : (
            <label className="outline">
              <Upload />
              Restore diary
              <input type="file" accept=".json" hidden onChange={file} />
            </label>
          )}
        </div>
        <small>AES-256-GCM · Encrypted on this device</small>
        {existing && !restore && !gate && record && (
          <button className="outline" onClick={() => protect(true)}>
            Protect a journal copy
          </button>
        )}
        {copy && <Transfer journal={record} close={() => protect(false)} />}
        {record?.recovery && (
          <button onClick={() => recovery(true)}>Use recovery key</button>
        )}
        {recover && (
          <Recovery
            store={store}
            backup={restore}
            lock={lock}
            close={() => recovery(false)}
          />
        )}
        <small>Ctrl + Shift + L locks your journal instantly.</small>
        <small>
          Early build · Use sample entries until the security review is
          complete.
        </small>
      </article>
    </section>
  );
}
