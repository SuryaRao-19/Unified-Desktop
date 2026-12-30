import React, { useMemo, useState } from "react";
import {
  Plus,
  Download,
  FileSpreadsheet,
  Trash2,
  Search,
  Star,
  Pencil,
} from "lucide-react";
import { blankTitle, metrics } from "./library";

const COLS = [
  ["A", "Title"],
  ["B", "List"],
];

const SECTIONS = [
  { key: "Movie", label: "Movies" },
  { key: "Series", label: "Series" },
  { key: "Anime", label: "Anime" },
];

function csvCell(v) {
  let s = String(v ?? "");
  if (/^[\s\uFEFF]*[=+@\-]/.test(s) || /^[\r\n\t]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}

export function VaultSheet({ data, update, openTitle, logMedia }) {
  const titles = data.titles || [];
  const [section, setSection] = useState("Movie");
  const [listFilter, setListFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("order");

  const sectionCounts = useMemo(
    () => ({
      Movie: titles.filter((t) => t.format === "Movie").length,
      Series: titles.filter((t) => t.format === "Series").length,
      Anime: titles.filter((t) => t.format === "Anime").length,
    }),
    [titles],
  );

  const sectionTitles = useMemo(
    () => titles.filter((t) => t.format === section),
    [titles, section],
  );

  const stats = useMemo(() => metrics(sectionTitles), [sectionTitles]);
  const sectionLabel =
    SECTIONS.find((s) => s.key === section)?.label || "Movies";

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = sectionTitles.filter((t) => {
      if (listFilter !== "All" && t.collection !== listFilter) return false;
      if (q) {
        const hay = `${t.name} ${t.genre} ${t.notes} ${t.status} ${t.shelf || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sortBy === "title") out.sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === "rating") out.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (sortBy === "year") out.sort((a, b) => (b.year || 0) - (a.year || 0));
    return out;
  }, [sectionTitles, listFilter, query, sortBy]);

  function commitRow(next) {
    const clean = { ...next, sample: false };
    update({
      titles: titles.map((t) => (t.id === clean.id ? clean : t)),
    });
  }

  function addRow() {
    const col = listFilter === "All" ? "Watchlist" : listFilter;
    const item = {
      ...blankTitle(col),
      id: crypto.randomUUID(),
      name: "",
      format: section,
      status: col === "Watched" ? "Completed" : "On Hold",
      episodes: 1,
      seen: col === "Watched" ? 1 : 0,
      seasons: [1],
      year: new Date().getFullYear(),
    };
    update({ titles: [item, ...titles] });
  }

  function removeRow(id) {
    update({
      titles: titles.filter((t) => t.id !== id),
      viewings: data.viewings?.filter((v) => v.titleId !== id),
    });
  }

  function toggleWatched(t, checked) {
    const updated = {
      ...t,
      collection: checked ? "Watched" : "Watchlist",
      status: checked ? "Completed" : "On Hold",
      seen: checked ? t.episodes : 0,
      sample: false,
    };
    if (checked && logMedia) logMedia(updated);
    else commitRow(updated);
  }

  function exportCSV() {
    const header = ["No.", "Title", "List", "Watched", "Year", "Rating", "Genre", "Notes"];
    const lines = [
      header.map(csvCell).join(","),
      ...rows.map((t, i) =>
        [
          i + 1,
          t.name,
          t.collection,
          t.collection === "Watched" ? "Yes" : "No",
          t.year || "",
          t.rating || "",
          t.genre,
          t.notes,
        ]
          .map(csvCell)
          .join(","),
      ),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + lines.join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }),
    );
    a.download = "WatchVault.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function exportExcel() {
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    for (const s of SECTIONS) {
      const ws = wb.addWorksheet(s.label);
      ws.columns = [
        { header: "No.", key: "no", width: 6 },
        { header: "Title", key: "name", width: 46 },
        { header: "List", key: "collection", width: 12 },
        { header: "Watched", key: "watched", width: 10 },
        { header: "Year", key: "year", width: 8 },
        { header: "Rating", key: "rating", width: 9 },
        { header: "Genre", key: "genre", width: 24 },
        { header: "Notes", key: "notes", width: 38 },
      ];
      ws.getRow(1).font = { bold: true };
      const list = titles.filter((x) => x.format === s.key);
      list.forEach((t, i) => {
        ws.addRow({
          no: i + 1,
          name: t.name,
          collection: t.collection,
          watched: t.collection === "Watched" ? "Yes" : "No",
          year: t.year || "",
          rating: t.rating || "",
          genre: t.genre,
          notes: t.notes,
        });
      });
    }
    const buf = await wb.xlsx.writeBuffer();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([buf], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
    a.download = "WatchVault.xlsx";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <section className="content vaultSheetPage">
      <header className="wrap">
        <div>
          <h1>WatchVault</h1>
          <p>
            {titles.length} total · {sectionCounts.Movie} movies ·{" "}
            {sectionCounts.Series} series · {sectionCounts.Anime} anime
          </p>
        </div>
        <div className="line wrap">
          <button className="outline" onClick={exportExcel}>
            <FileSpreadsheet />
            Excel
          </button>
          <button className="outline" onClick={exportCSV}>
            <Download />
            CSV
          </button>
          <button className="primary" onClick={addRow}>
            <Plus />
            Add {section.toLowerCase()}
          </button>
        </div>
      </header>

      <div className="vaultStatsStrip">
        <div className="vsCard">
          <small>{sectionLabel}</small>
          <b>{sectionTitles.length}</b>
        </div>
        <div className="vsCard">
          <small>Watched</small>
          <b>{stats.watched.length}</b>
        </div>
        <div className="vsCard">
          <small>Watchlist</small>
          <b>{stats.queue.length}</b>
        </div>
        <div className="vsCard">
          <small>Avg rating</small>
          <b>{stats.average}</b>
        </div>
      </div>

      <div className="vaultSheetPanel">
        <div className="vsSheetTabs" role="tablist" aria-label="Library sections">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              role="tab"
              aria-selected={section === s.key}
              className={section === s.key ? "active" : ""}
              onClick={() => setSection(s.key)}
            >
              <span>{s.label}</span>
              <small>{sectionCounts[s.key]}</small>
            </button>
          ))}
        </div>

        <div className="vsToolbar">
          <div className="vsPills">
            {["All", "Watched", "Watchlist"].map((v) => (
              <button
                key={v}
                className={listFilter === v ? "active" : ""}
                onClick={() => setListFilter(v)}
              >
                {v}
              </button>
            ))}
          </div>
          <label className="vsSearch">
            <Search size={14} />
            <input
              type="search"
              placeholder={`Search ${sectionLabel.toLowerCase()}, genre, notes...`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Sort rows"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="order">List order</option>
            <option value="title">Title A–Z</option>
            <option value="rating">Top rated</option>
            <option value="year">Newest year</option>
          </select>
        </div>

        <div className="vsFormula">
          <span className="vsFx">fx</span>
          <span>
            =COUNTA({sectionLabel}!A:A) · {rows.length} shown · Inline edits save automatically
          </span>
        </div>

        <div className="vsScroll">
          <table className="vsTable vsTableSimple">
            <thead>
              <tr>
                <th className="vsIdx">#</th>
                <th>
                  <span className="vsLetter">A</span> Title
                </th>
                <th className="vsListCol">
                  <span className="vsLetter">B</span> List
                </th>
                <th className="vsAct">Actions</th>
                <th className="vsDoneCol">Watched</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t, i) => {
                const isWatched = t.collection === "Watched";
                return (
                  <tr key={t.id} className={isWatched ? "vsRowWatched" : ""}>
                    <td className="vsIdx">{i + 1}</td>
                    <td>
                      <input
                        className="vsTitleIn"
                        value={t.name}
                        placeholder="Title..."
                        onChange={(e) => commitRow({ ...t, name: e.target.value })}
                      />
                    </td>
                    <td className="vsListCol">
                      <select
                        value={t.collection}
                        onChange={(e) =>
                          toggleWatched(t, e.target.value === "Watched")
                        }
                      >
                        <option value="Watched">Watched</option>
                        <option value="Watchlist">Watchlist</option>
                      </select>
                    </td>
                    <td className="vsAct">
                      <div className="vsActWrap">
                        <button
                          type="button"
                          className="vsIconBtn"
                          title={t.favorite ? "Unfavorite" : "Favorite"}
                          onClick={() =>
                            commitRow({ ...t, favorite: !t.favorite })
                          }
                        >
                          <Star
                            size={14}
                            fill={t.favorite ? "#f59e0b" : "none"}
                            color={t.favorite ? "#f59e0b" : "currentColor"}
                          />
                        </button>
                        {openTitle && (
                          <button
                            type="button"
                            className="vsIconBtn"
                            title="Details (year, rating, genre, notes)"
                            onClick={() => openTitle(t)}
                          >
                            <Pencil size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="vsIconBtn danger"
                          title="Delete row"
                          onClick={() => removeRow(t.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                    <td className="vsDoneCol">
                      <label
                        className="vsTickLabel"
                        title={isWatched ? "Mark as unwatched" : "Mark as watched"}
                      >
                        <input
                          type="checkbox"
                          className="vsTick"
                          checked={isWatched}
                          onChange={(e) => toggleWatched(t, e.target.checked)}
                        />
                      </label>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && (
                <tr>
                  <td colSpan={COLS.length + 3} className="vsEmpty">
                    <div>
                      <b>Your {sectionLabel} sheet is ready</b>
                      <p>Add a row to start tracking {sectionLabel.toLowerCase()} in this section.</p>
                      <button className="primary" onClick={addRow}>
                        <Plus />
                        Add first {section.toLowerCase()}
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
