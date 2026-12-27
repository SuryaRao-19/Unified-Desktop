import React, { useState } from "react";
import { Modal } from "./ui";
import { applyCalendar, previewCalendar } from "./ical";
import { periodText } from "./planning";
export function CalendarImport({ events, save, close }) {
  const [preview, set] = useState(null),
    [error, warn] = useState(""),
    [selected, choose] = useState([]);
  async function read(e) {
    const file = e.target.files[0];
    if (!file) return;
    warn("");
    set(null);
    try {
      if (file.size > 3 * 1024 * 1024) throw Error("Select a file under 3 MB.");
      const result = previewCalendar(await file.text(), events);
      set(result);
      choose(result.changes.filter((c) => !c.old));
    } catch (err) {
      warn(err.message);
    }
  }
  return (
    <Modal title="Import calendar" close={close}>
      <div className="nextStack">
        <p>
          Choose an .ics file to add events or refresh matching IDs. Changes to
          existing events need your selection. Missing events stay on your
          calendar.
        </p>
        <input
          aria-label="Calendar file"
          type="file"
          accept=".ics,text/calendar"
          onChange={read}
        />
        <small>
          Supports single-day and overnight events in local time or UTC.
          Repeating events, named time zones and unsupported dates are skipped.
          New reminders start off.
        </small>
        {error && <p role="alert">{error}</p>}
        {preview && (
          <>
            <b>
              {preview.changes.length} available · {preview.duplicates}{" "}
              duplicates · {preview.skipped} skipped
            </b>
            <div className="importChoices">
              {preview.changes.map((c) => (
                <label key={c.event.id} className="checkLine">
                  <input
                    type="checkbox"
                    checked={selected.includes(c)}
                    onChange={(e) =>
                      choose(
                        e.target.checked
                          ? [...selected, c]
                          : selected.filter((x) => x !== c),
                      )
                    }
                  />
                  <span>
                    {c.old ? "Update" : "Add"} · {c.event.title}
                    <small>
                      {c.event.date} · {periodText(c.event)}
                    </small>
                    {c.old && (
                      <small>
                        Replaces {c.old.title} · {c.old.date} ·{" "}
                        {periodText(c.old)}
                      </small>
                    )}
                  </span>
                </label>
              ))}
            </div>
            <button
              className="primary"
              disabled={!selected.length}
              onClick={() => {
                if (save(applyCalendar(events, selected))) close();
              }}
            >
              Import selected ({selected.length})
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
