const {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  Tray,
  Notification,
  nativeImage,
  powerMonitor,
  globalShortcut,
} = require("electron");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const fs = require("node:fs");
const profile =
  process.env.UNIFIED_TEST_PROFILE ||
  path.join(app.getPath("appData"), "Unified Desktop 2 Alpha");
fs.mkdirSync(profile, { recursive: true });
app.setPath("userData", profile);
if (process.platform === "win32")
  app.setAppUserModelId("desktop.unified.v2.alpha");
const html = path.join(__dirname, "dist", "index.html");
let db,
  main,
  widget,
  tray,
  quitting = false;
function create(compact = false) {
  const win = new BrowserWindow({
    title: compact ? "Planner" : "Unified Desktop",
    width: compact ? 365 : 1380,
    height: compact ? 520 : 900,
    minWidth: compact ? 300 : 760,
    minHeight: compact ? 320 : 520,
    alwaysOnTop: compact,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (ev) => ev.preventDefault());
  win.once("ready-to-show", () => win.show());
  win.loadFile(html, compact ? { hash: "widget" } : {});
  return win;
}
function show() {
  if (main.isMinimized()) main.restore();
  main.show();
  main.focus();
}
function capture() {
  show();
  main.webContents.send("capture-command");
}
const accelerator = "CommandOrControl+Shift+Space";
function bindShortcut(enabled) {
  try {
    if (!enabled) globalShortcut.unregister(accelerator);
    else if (!globalShortcut.isRegistered(accelerator))
      globalShortcut.register(accelerator, capture);
    return globalShortcut.isRegistered(accelerator);
  } catch {
    return false;
  }
}
function openWidget() {
  if (widget && !widget.isDestroyed()) {
    widget.show();
    widget.focus();
    return;
  }
  widget = create(true);
  widget.on("closed", () => (widget = null));
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => main && show());
  app.on("before-quit", () => (quitting = true));
  app.on("will-quit", () => {
    globalShortcut.unregisterAll();
    db?.close();
  });
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(() => {
    const dbFile = path.join(app.getPath("userData"), "unified-v2.sqlite");
    db = new DatabaseSync(dbFile);
    // Daily rolling backup (keeps last 7 snapshots in userData\backups)
    try {
      if (fs.existsSync(dbFile) && fs.statSync(dbFile).size > 0) {
        const bkDir = path.join(app.getPath("userData"), "backups");
        fs.mkdirSync(bkDir, { recursive: true });
        const d = new Date();
        const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const dest = path.join(bkDir, `unified-${stamp}.sqlite`);
        if (!fs.existsSync(dest)) fs.copyFileSync(dbFile, dest);
        const backups = fs.readdirSync(bkDir).filter((f) => /^unified-\d{4}-\d{2}-\d{2}\.sqlite$/.test(f)).sort();
        while (backups.length > 7) {
          try { fs.unlinkSync(path.join(bkDir, backups.shift())); } catch { break; }
        }
      }
    } catch {}
    db.exec(
      "CREATE TABLE IF NOT EXISTS profile (id INTEGER PRIMARY KEY, data TEXT NOT NULL)",
    );
    const get = db.prepare("SELECT data FROM profile WHERE id=1");
    const write = db.prepare("INSERT OR REPLACE INTO profile VALUES (1, ?)");
    ipcMain.on("read-state", (ev) => {
      ev.returnValue = get.get()?.data ?? null;
    });
    ipcMain.on("save-state", (ev, json) => {
      try {
        if (
          ev.sender !== main.webContents ||
          typeof json !== "string" ||
          JSON.parse(json).version !== 2
        )
          throw Error();
        write.run(json);
        ev.returnValue = true;
        widget?.webContents.send("refresh");
      } catch {
        ev.returnValue = false;
      }
    });
    ipcMain.on("show", show);
    ipcMain.on("widget", openWidget);
    ipcMain.on("fullscreen", (ev, on) => {
      if (ev.sender === main?.webContents && main && !main.isDestroyed()) {
        main.setFullScreen(Boolean(on));
      }
    });
    ipcMain.on("notify", (ev, msg) => {
      if (ev.sender === main.webContents && Notification.isSupported()) {
        const n = new Notification({
          title: "Unified · Reminder",
          body: String(msg),
        });
        n.on("click", show);
        n.show();
      }
    });
    db.exec(
      "CREATE TABLE IF NOT EXISTS local_options (name TEXT PRIMARY KEY, enabled INTEGER NOT NULL)",
    );
    const setting = db.prepare(
      "SELECT enabled FROM local_options WHERE name='capture'",
    );
    const setOption = db.prepare(
      "INSERT OR REPLACE INTO local_options VALUES ('capture',?)",
    );
    ipcMain.on("capture-shortcut", (ev, value) => {
      if (ev.sender !== main?.webContents) {
        ev.returnValue = false;
        return;
      }
      try {
        if (typeof value === "boolean") {
          const actual = bindShortcut(value);
          setOption.run(Number(actual));
        }
        ev.returnValue = globalShortcut.isRegistered(accelerator);
      } catch {
        ev.returnValue = false;
      }
    });
    main = create();
    if (setting.get()?.enabled) bindShortcut(true);

    try {
      const icon = nativeImage.createFromPath(path.join(__dirname, "icon.png"));
      tray = new Tray(icon);
      tray.setToolTip("Unified Desktop");
      tray.setContextMenu(
        Menu.buildFromTemplate([
          { label: "Open Unified", click: show },
          { label: "Quick search", click: capture },
          { label: "Planner widget", click: openWidget },
          { type: "separator" },
          { label: "Quit", click: () => app.quit() },
        ]),
      );
      tray.on("click", show);
    } catch {
      tray = null;
    }
    main.on("close", (ev) => {
      if (!quitting && tray) {
        ev.preventDefault();
        main.hide();
      } else if (!quitting) app.quit();
    });
    powerMonitor.on("suspend", () => main.webContents.send("lock"));
    powerMonitor.on("lock-screen", () => main.webContents.send("lock"));
  });
}

// Only a fixed consent request leaves this process. No journal data or user input.
let pendingHello = false;
ipcMain.handle("journal-consent", async ({ senderFrame }) => {
  if (
    process.platform !== "win32" ||
    pendingHello ||
    !main ||
    main.isDestroyed() ||
    senderFrame !== main.webContents.mainFrame ||
    !main.isFocused()
  )
    return false;
  pendingHello = true;
  const command = `
 $ErrorActionPreference = 'Stop'
 Add-Type -AssemblyName System.Runtime.WindowsRuntime
 $null = [Windows.Security.Credentials.UI.UserConsentVerifier,Windows.Security.Credentials.UI,ContentType=WindowsRuntime]
 $resultType = [Windows.Security.Credentials.UI.UserConsentVerificationResult,Windows.Security.Credentials.UI,ContentType=WindowsRuntime]
 $op = [Windows.Security.Credentials.UI.UserConsentVerifier]::RequestVerificationAsync('Open your Unified journal')
 $method = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' } | Select-Object -First 1
 $task = $method.MakeGenericMethod($resultType).Invoke($null,@($op))
 $task.Wait()
 [Console]::Write($task.Result.ToString())`;
  try {
    const file = path.join(
      process.env.SystemRoot,
      "System32",
      "WindowsPowerShell",
      "v1.0",
      "powershell.exe",
    );
    const { stdout } = await require("node:util").promisify(
      require("node:child_process").execFile,
    )(file, ["-NoProfile", "-NonInteractive", "-Command", command], {
      windowsHide: true,
      timeout: 60000,
    });
    return stdout.trim() === "Verified";
  } catch {
    return false;
  } finally {
    pendingHello = false;
  }
});
