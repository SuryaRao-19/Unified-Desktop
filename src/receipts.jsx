import React, { useState } from "react";
import { Modal, Select, Icon } from "./ui";
import { amount, money } from "./money";
import { bankRows } from "./wealth";
import { duplicateCount } from "./ledger";
import { ScanText, Trash2 } from "lucide-react";
async function scan(image) {
  const { createWorker } = await import("tesseract.js");
  const base = new URL("./assets/ocr/", location.href).href;
  const worker = await createWorker("eng", 1, {
    workerPath: base + "worker.min.js",
    corePath: base + "tesseract-core-lstm.wasm.js",
    langPath: base,
    workerBlobURL: false,
    cacheMethod: "none",
  });
  try {
    return (await worker.recognize(image)).data.text;
  } finally {
    await worker.terminate();
  }
}
export async function photo(file, maxSize = 1450) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 12e6
  )
    throw Error("Choose a JPG, PNG or WebP under 12 MB.");
  const img = await createImageBitmap(file);
  const ratio = Math.min(1, maxSize / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * ratio);
  canvas.height = Math.round(img.height * ratio);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  const result = canvas.toDataURL("image/jpeg", 0.79);
  if (result.length > 1100000)
    throw Error("Please crop this image and try again.");
  return result;
}
export function Receipt({ item, save, close }) {
  const [src, image] = useState(item.receipt || ""),
    [text, read] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [split, share] = useState(!!item.split),
    [gross, change] = useState((item.amount / 100).toFixed(2));
  async function run(fn) {
    wait(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(e.message || "Could not read this image.");
    } finally {
      wait(false);
    }
  }
  const suggestion = text
    .split("\n")
    .reverse()
    .find((line) => /\btotal\b/i.test(line))
    ?.match(/\d[\d,]*\.\d\d/g)
    ?.at(-1)
    ?.replaceAll(",", "");
  function submit(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      const owed = split ? amount(f.get("owed")) : 0,
        total = amount(gross);
      if (split && (owed <= 0 || owed > total || !f.get("with").trim()))
        throw Error("Enter a name and a share within the expense total.");
      if (total < 0 && item.kind === "Income")
        throw Error("Income must be positive.");
      if (
        save({
          ...item,
          amount: total,
          receipt: src || undefined,
          split: split
            ? { with: f.get("with").trim(), owed, settled: f.has("settled") }
            : undefined,
        })
      )
        close();
    } catch (e) {
      fail(e.message);
    }
  }
  return (
    <Modal title="Receipt & split" close={close}>
      <form onSubmit={submit}>
        <h3>{item.label || "Untitled transaction"}</h3>
        <small>
          Images are compressed and included in the ordinary profile and JSON
          backup.
        </small>
        <label className="outline">
          Attach receipt
          <input
            hidden
            type="file"
            aria-label="Receipt image"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files[0];
              if (file)
                run(async () => {
                  image(await photo(file));
                  read("");
                });
            }}
          />
        </label>
        {src && (
          <>
            <img className="receiptPreview" src={src} alt="Attached receipt" />
            <div className="line">
              <button
                type="button"
                className="outline"
                disabled={busy}
                onClick={() =>
                  run(async () =>
                    read(
                      (await scan(src)).trim() || "No English text detected",
                    ),
                  )
                }
              >
                <ScanText />
                Scan locally
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  image("");
                  read("");
                }}
              >
                Remove image
              </button>
            </div>
          </>
        )}
        {busy && <small>Processing on your device…</small>}
        {text && (
          <>
            <textarea readOnly aria-label="Recognized text" value={text} />
            {suggestion && (
              <button type="button" onClick={() => change(suggestion)}>
                Use scanned total {suggestion}
              </button>
            )}
          </>
        )}
        <label>
          Transaction total
          <input
            value={gross}
            onChange={(e) => change(e.target.value)}
            required
          />
        </label>
        {item.kind !== "Income" && (
          <label className="checkLine">
            <input
              type="checkbox"
              checked={split}
              onChange={(e) => share(e.target.checked)}
            />
            Split expense
          </label>
        )}
        {split && (
          <>
            <div className="pair">
              <label>
                Shared with
                <input name="with" required defaultValue={item.split?.with} />
              </label>
              <label>
                Owed to you
                <input
                  name="owed"
                  required
                  defaultValue={
                    item.split
                      ? item.split.owed / 100
                      : (Number(gross) / 2).toFixed(2)
                  }
                />
              </label>
            </div>
            <label className="checkLine">
              <input
                type="checkbox"
                name="settled"
                defaultChecked={item.split?.settled}
              />
              Settled
            </label>
            <small>
              The full payment stays in expenses. Record money received as a
              refund separately.
            </small>
          </>
        )}
        {error && <small role="alert">{error}</small>}
        <button disabled={busy} className="primary">
          Save details
        </button>
      </form>
    </Modal>
  );
}
export function Statement({ rows, commit, close, payments }) {
  const [source, set] = useState(""),
    [format, change] = useState("DMY"),
    [name, choose] = useState(payments[0] || "Bank");
  let items = [],
    error = "";
  try {
    if (source) items = bankRows(source, name, format);
  } catch (e) {
    error = e.message;
  }
  return (
    <Modal title="Import bank statement" close={close}>
      <div className="assetStack">
        <p>
          CSV with Date, Description and Debit / Credit or a signed Amount.
          Positive signed values are income. ISO dates are always accepted.
        </p>
        <input
          type="file"
          accept=".csv"
          aria-label="Statement CSV"
          onChange={async (e) => {
            const file = e.target.files[0];
            set("");
            if (!file) return;
            if (file.size > 5e6) return alert("Use a CSV under 5 MB.");
            set(await file.text());
          }}
        />
        <div className="pair">
          <label>
            Payment
            <input
              value={name}
              list="payments"
              onChange={(e) => choose(e.target.value)}
            />
          </label>
          <label>
            Date order
            <Select
              value={format}
              onChange={(e) => change(e.target.value)}
              options={["DMY", "MDY"]}
            />
          </label>
        </div>
        {error && <small role="alert">{error}</small>}
        {items.length > 0 && (
          <>
            <strong>
              {items.length} rows · {duplicateCount(rows, items)} possible
              duplicates
            </strong>
            <div className="previewRows">
              {items.map((r) => (
                <div key={r.id} className="assetRow">
                  <div className="stretch">
                    {r.label}
                    <small>
                      {r.date} · {r.kind}
                    </small>
                  </div>
                  {money(r.amount)}
                </div>
              ))}
            </div>
            <button
              className="primary"
              disabled={!name.trim()}
              onClick={() => {
                if (commit([...rows, ...items])) close(true);
              }}
            >
              Append all rows
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
export function SavedViews({ w, save, filters, sort, apply, close }) {
  return (
    <Modal title="Saved filters" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const name = new FormData(e.target).get("name").trim();
          if (
            name &&
            save({
              ...w,
              views: [
                ...w.views,
                { name, id: crypto.randomUUID(), filters, sort },
              ],
            })
          )
            close();
        }}
      >
        <p>
          Reuse this search, category, payment method, transaction type and sort
          order in any month.
        </p>
        <label>
          Filter name
          <input name="name" maxLength="48" required />
        </label>
        <button className="primary">Save current filters</button>
        {w.views.map((v) => (
          <div key={v.id} className="line">
            <button className="outline" type="button" onClick={() => apply(v)}>
              {v.name}
            </button>
            <Icon
              icon={Trash2}
              label={"Remove " + v.name}
              onClick={() =>
                save({ ...w, views: w.views.filter((x) => v !== x) })
              }
            />
          </div>
        ))}
      </form>
    </Modal>
  );
}
