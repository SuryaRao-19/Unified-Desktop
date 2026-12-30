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
export function Journal({ onBack }) {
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
  const [showHint, setShowHint] = useState(false);
  const savedHint = localStorage.getItem(store + "-hint") || "";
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
      if (setup) {
        const hint = String(form.get("hint") || "").trim();
        if (hint) localStorage.setItem(store + "-hint", hint);
        else localStorage.removeItem(store + "-hint");
      }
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
    <Diary session={session} store={store} lock={lock} onBack={onBack} />
  ) : (
    <section className="content journal simpleLock">
      <article className="simpleLockCard">
        {onBack && (
          <button type="button" className="lockBackBtn" onClick={onBack}>
            ← Back
          </button>
        )}
        <div className="simpleLockIcon">
          <BookLock />
        </div>
        <h1>Journal</h1>
        <p className="simpleLockSub">
          {setup
            ? "Set a password to lock your journal."
            : restore
              ? "Enter backup password to restore."
              : "Enter your password to unlock."}
        </p>
        {gate && existing ? (
          <>
            <button className="primary" disabled={prompting} onClick={consent}>
              {prompting ? "Waiting for Windows…" : "Unlock with Windows Hello"}
            </button>
            {error && <strong role="alert">{error}</strong>}
          </>
        ) : (
          <form inert={recover} key={epoch.current} onSubmit={unlock}>
            <input
              name="password"
              type="password"
              aria-label="Password"
              autoComplete={setup ? "new-password" : "current-password"}
              required
              minLength="1"
              placeholder={setup ? "Create password" : "Password"}
            />
            {setup && (
              <>
                <input
                  name="confirm"
                  type="password"
                  aria-label="Confirm password"
                  required
                  minLength="1"
                  autoComplete="new-password"
                  placeholder="Confirm password"
                />
                <input
                  name="hint"
                  type="text"
                  aria-label="Password hint (optional)"
                  autoComplete="off"
                  maxLength={120}
                  placeholder="Password hint (optional)"
                />
              </>
            )}
            {!setup && !restore && savedHint && (
              <div className="hintRow">
                {showHint ? (
                  <small className="hintText">Hint: {savedHint}</small>
                ) : (
                  <button
                    type="button"
                    className="hintToggle"
                    onClick={() => setShowHint(true)}
                  >
                    Show password hint
                  </button>
                )}
              </div>
            )}
            {error && <strong role="alert">{error}</strong>}
            <button className="primary" disabled={busy}>
              {busy
                ? "Opening…"
                : setup
                  ? "Create journal"
                  : restore
                    ? "Restore"
                    : "Unlock"}
            </button>
          </form>
        )}
        <div className="simpleLockLinks">
          {existing && (
            <button onClick={download}>
              <Download />
              Backup
            </button>
          )}
          {restore ? (
            <button onClick={() => load(null)}>Cancel</button>
          ) : (
            <label>
              <Upload />
              Restore
              <input type="file" accept=".json" hidden onChange={file} />
            </label>
          )}
          {record?.recovery && (
            <button onClick={() => recovery(true)}>Recovery key</button>
          )}
        </div>
        {copy && <Transfer journal={record} close={() => protect(false)} />}
        {recover && (
          <Recovery
            store={store}
            backup={restore}
            lock={lock}
            close={() => recovery(false)}
          />
        )}
      </article>
    </section>
  );
}
