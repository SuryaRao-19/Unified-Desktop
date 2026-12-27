import React, { useRef, useState, useEffect } from "react";
import { Modal, Icon } from "./ui";
import {
  Mic,
  Square,
  Trash2,
  Paperclip,
  Download,
  ShieldCheck,
} from "lucide-react";
import { photo } from "./receipts";

const types = [
  "application/pdf",
  "audio/webm",
  "audio/ogg",
  "audio/wav",
  "audio/mpeg",
];
const asData = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
export function Attachments({ entries, item, edit, close }) {
  const [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [recording, record] = useState(false);
  const mounted = useRef(true),
    recorder = useRef(),
    timeout = useRef();
  const files = item.media || [];
  const space = Object.values(entries).reduce(
    (sum, e) => sum + (e.media || []).reduce((n, m) => n + m.src.length, 0),
    0,
  );
  const limit = 2500000;
  function stop() {
    clearTimeout(timeout.current);
    const r = recorder.current;
    if (r && r.state !== "inactive") r.stop();
    r?.stream.getTracks().forEach((t) => t.stop());
    recorder.current = null;
  }
  useEffect(() => {
    return () => {
      mounted.current = false;
      stop();
    };
  }, []);
  async function add(file) {
    if (!file) return;
    fail("");
    wait(true);
    try {
      let src;
      if (file.type.startsWith("image/")) src = await photo(file, 1200);
      else {
        if (file.size > 900000 || !types.includes(file.type))
          throw Error("Choose a photo, PDF or audio file under 900 KB.");
        src = await asData(file);
      }
      if (space + src.length > limit)
        throw Error(
          "Attachment limit reached. Remove a file or choose a smaller one.",
        );
      if (mounted.current)
        edit({ media: [...files, { src, name: file.name.slice(0, 150) }] });
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  async function start() {
    let stream;
    fail("");
    wait(true);
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = new MediaRecorder(stream, {
        mimeType: "audio/webm",
        audioBitsPerSecond: 32000,
      });
      const chunks = [];
      recorder.current = r;
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (mounted.current) {
          record(false);
          add(new File(chunks, "Voice note.webm", { type: "audio/webm" }));
        }
      };
      r.start();
      record(true);
      timeout.current = setTimeout(stop, 60000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      fail("Microphone unavailable. You can drop an existing audio file here.");
    } finally {
      wait(false);
    }
  }
  return (
    <Modal title="Private attachments" close={close}>
      <div
        className="assetStack"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!busy && !recording) add(e.dataTransfer.files[0]);
        }}
        onPaste={(e) => {
          if (e.clipboardData.files.length && !busy && !recording) {
            e.preventDefault();
            add(e.clipboardData.files[0]);
          }
        }}
      >
        <label className="dropFile">
          <Paperclip />
          Drop a photo, PDF or audio clip here
          <input
            hidden
            type="file"
            disabled={busy || recording}
            aria-label="Attach private file"
            accept="image/png,image/jpeg,image/webp,audio/webm,audio/ogg,audio/wav,audio/mpeg,application/pdf"
            onChange={(e) => {
              add(e.target.files[0]);
              e.target.value = "";
            }}
          />
          <small>
            Click to browse or paste an image. If your file picker locks the
            journal, use drag and drop.
          </small>
        </label>
        <button
          className="outline"
          disabled={busy}
          onClick={recording ? stop : start}
        >
          {recording ? (
            <>
              <Square />
              Stop recording
            </>
          ) : (
            <>
              <Mic />
              Record voice note · 60s max
            </>
          )}
        </button>
        <small>
          Media allowance · {Math.round((space * 100) / limit)}% used across all
          notebooks. Check for Saved · Encrypted before leaving.
        </small>
        {error && <small role="alert">{error}</small>}
        {files.map((file, i) => (
          <div className="privateFile" key={i}>
            {file.src.startsWith("data:image/") && (
              <img src={file.src} alt={file.name} />
            )}
            {file.src.startsWith("data:audio/") && (
              <audio controls src={file.src} />
            )}
            <div className="line">
              <span>{file.name}</span>
              <div className="spacer" />
              <a
                download={file.name}
                href={file.src}
                title="Save unencrypted copy"
                onClick={(e) => {
                  if (!confirm("Save a decrypted copy outside the journal?"))
                    e.preventDefault();
                }}
              >
                <Download />
              </a>
              <Icon
                icon={Trash2}
                disabled={busy || recording}
                label={"Remove " + file.name}
                onClick={() => {
                  if (confirm("Remove this attachment?"))
                    edit({ media: files.filter((_, j) => i !== j) });
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
