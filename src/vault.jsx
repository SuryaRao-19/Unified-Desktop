import React, { useState } from "react";
import {
  Star,
  Plus,
  Trash2,
  LayoutGrid,
  List,
  Shuffle,
  Heart,
  ArrowRight,
  CalendarPlus,
  ChevronRight,
  ChevronLeft,
  Clapperboard,
  CheckCircle2,
  Search,
  Library,
  BarChart3,
  Upload,
  Film,
  Bookmark,
  Check,
  Layers3,
  RotateCcw,
} from "lucide-react";
import { Modal, Icon, Select, Stats } from "./ui";
import {
  formats,
  statuses,
  priorities,
  blankTitle,
  samples,
  metrics,
  advance,
  position,
  seasonCounts,
  viewingStats,
  filterLibrary,
  progress,
} from "./library";
import { Poster, Artwork, localPoster, variantFor } from "./poster";
import { durationText } from "./planning";
import { key, add } from "./model";
import "./cinema.css";
import { HistoryButton } from "./activity";

const shelves = (titles) =>
  [...new Set(titles.map((t) => t.shelf).filter(Boolean))].sort();
export function TitleEditor({ title, titles, close, save }) {
  const [t, set] = useState({
      ...title,
      runtime: title.runtime || "",
      year: title.year || "",
    }),
    [counts, split] = useState((title.seasons || [title.episodes]).join(", ")),
    [busy, loading] = useState(false),
    [err, error] = useState("");
  const patch = (v) => set((old) => ({ ...old, ...v }));
  const field = (k) => ({
    value: t[k] ?? "",
    onChange: (e) => patch({ [k]: e.target.value }),
  });
  const watched = t.collection === "Watched",
    movie = t.format === "Movie";
  const seasons = movie ? [1] : seasonCounts(counts);
  const episodes = seasons?.reduce((n, s) => n + s, 0) || 0;
  const seen = !watched
    ? 0
    : t.status === "Completed"
      ? episodes
      : movie
        ? 0
        : Number(t.seen);
  async function load(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    loading(true);
    error("");
    try {
      patch({ poster: await localPoster(file) });
    } catch {
      error("Could not read this image. Use a PNG, JPEG or WebP under 10 MB.");
    } finally {
      loading(false);
    }
  }
  function submit(e) {
    e.preventDefault();
    if (!t.name.trim() || !seasons || busy) return;
    save({
      ...t,
      id: t.id || crypto.randomUUID(),
      sample: false,
      name: t.name.trim(),
      shelf: t.shelf?.trim() || "",
      genre: t.genre.trim(),
      rating: +t.rating,
      year: +t.year,
      runtime: +t.runtime,
      seasons,
      episodes,
      seen,
      status: watched && seen === episodes ? "Completed" : t.status,
    });
  }
  return (
    <Modal title={t.id ? "Edit title" : "Add title"} close={close}>
      <form className="filmForm" onSubmit={submit}>
        <div className="filmTop">
          <div>
            <Poster t={t} />
            <label className="outline">
              <Upload />
              Poster
              <input
                className="sr"
                type="file"
                aria-label="Upload poster"
                onChange={load}
                disabled={busy}
                accept="image/jpeg,image/png,image/webp"
              />
            </label>
            {t.poster && (
              <button type="button" onClick={() => patch({ poster: "" })}>
                Remove poster
              </button>
            )}
          </div>
          <div>
            <label>
              Title
              <input required maxLength="180" {...field("name")} />
            </label>
            <div className="pair">
              <label>
                Collection
                <Select
                  options={["Watched", "Watchlist"]}
                  {...field("collection")}
                />
              </label>
              <label>
                Format
                <Select
                  aria-label="Format"
                  options={formats}
                  {...field("format")}
                  onChange={(e) => {
                    const format = e.target.value;
                    patch({
                      format,
                      ...(!t.id && movie && format !== "Movie"
                        ? { status: "Watching" }
                        : {}),
                    });
                  }}
                />
              </label>
            </div>
            <div className="pair">
              {watched ? (
                <label>
                  Status
                  <Select
                    aria-label="Status"
                    options={statuses}
                    {...field("status")}
                    onChange={(e) =>
                      patch({
                        status: e.target.value,
                        ...(e.target.value === "Rewatching" ? { seen: 0 } : {}),
                      })
                    }
                  />
                </label>
              ) : (
                <label>
                  Priority
                  <Select options={priorities} {...field("priority")} />
                </label>
              )}
              <label>
                Genre
                <input {...field("genre")} placeholder="Drama, Mystery" />
              </label>
            </div>
            <div className="pair">
              <label>
                Personal rating
                <select {...field("rating")}>
                  <option value={0}>Unrated</option>
                  {Array.from({ length: 10 }, (_, i) => (
                    <option value={i + 1} key={i}>
                      {i + 1} / 10
                    </option>
                  ))}
                </select>
              </label>
              <label className="checkLine">
                <input
                  type="checkbox"
                  checked={t.favorite}
                  onChange={(e) => patch({ favorite: e.target.checked })}
                />
                Favorite
              </label>
            </div>
          </div>
        </div>
        {err && <p role="alert">{err}</p>}
        {!movie && (
          <div className="workBox">
            <div className="pair">
              <label>
                Episodes per season
                <input
                  required
                  placeholder="8, 10, 12"
                  value={counts}
                  onChange={(e) => split(e.target.value)}
                />
              </label>
              {watched && t.status !== "Completed" && (
                <label>
                  Episodes seen
                  <input
                    required
                    type="number"
                    min="0"
                    max={episodes}
                    {...field("seen")}
                  />
                </label>
              )}
            </div>
            <small>
              {seasons
                ? episodes + " episodes · Separate season lengths with commas."
                : "Enter a positive whole number per season, separated by commas."}
            </small>
          </div>
        )}
        <div className="filmMeta">
          <label>
            Year
            <input
              type="number"
              min="1"
              max="9999"
              placeholder="Optional"
              {...field("year")}
            />
          </label>
          <label>
            {movie ? "Runtime (min)" : "Min per episode"}
            <input type="number" min="1" max="1440" {...field("runtime")} />
          </label>
          <label>
            Shelf
            <input
              aria-label="Shelf"
              list="shelves"
              maxLength="60"
              placeholder="Weekend picks"
              {...field("shelf")}
            />
            <datalist id="shelves">
              {shelves(titles).map((n) => (
                <option key={n}>{n}</option>
              ))}
            </datalist>
          </label>
        </div>
        <details open={!!t.creator || !!t.synopsis}>
          <summary>Creator and synopsis</summary>
          <label>
            Director or creator
            <input {...field("creator")} />
          </label>
          <label>
            Synopsis
            <textarea {...field("synopsis")} />
          </label>
        </details>
        <label>
          Notes
          <textarea
            placeholder="Your thoughts or review…"
            {...field("notes")}
          />
        </label>
        {titles.some(
          (v) =>
            t.id !== v.id &&
            t.name.trim().toLowerCase() === v.name.toLowerCase(),
        ) && <small>A title with this name is already in your library.</small>}
        <footer>
          {t.id && (
            <Icon
              icon={Trash2}
              label="Delete title"
              onClick={() => {
                if (confirm("Delete " + t.name + " and its viewing history?"))
                  save(null);
              }}
            />
          )}
          <div className="spacer" />
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button
            disabled={busy || !t.name.trim() || !seasons}
            className="primary"
          >
            {busy ? "Reading poster…" : "Save title"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
function SeasonDialog({ t, save, close }) {
  const seasons = t.seasons || [t.episodes];
  const [seen, set] = useState(t.seen);
  let before = 0;
  return (
    <Modal title="Episode tracker" close={close}>
      <div className="episodeTracker">
        <h3>{t.name}</h3>
        <p>
          Choose the last episode you finished. Earlier episodes count as
          watched.
        </p>
        {seasons.map((length, i) => {
          const start = before;
          before += length;
          const n = Math.max(0, Math.min(length, seen - start));
          return (
            <div key={i}>
              <header>
                <h3>Season {i + 1}</h3>
                <small>
                  {n} of {length}
                </small>
              </header>
              {length <= 100 ? (
                <div className="episodeGrid">
                  {Array.from({ length }, (_, j) => (
                    <button
                      key={j}
                      aria-label={"Season " + (i + 1) + " episode " + (j + 1)}
                      className={n > j ? "chosen" : "outline"}
                      onClick={() => set(start + j + 1)}
                    >
                      {j + 1}
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  aria-label={"Season " + (i + 1) + " progress"}
                  type="range"
                  min="0"
                  max={length}
                  value={n}
                  onChange={(e) => set(start + Number(e.target.value))}
                />
              )}
            </div>
          );
        })}
        <div className="meter">
          <i style={{ width: (100 * seen) / t.episodes + "%" }} />
        </div>
        <small>
          {seen} of {t.episodes} ·{" "}
          {seen === t.episodes
            ? "Completed"
            : "Next " + position({ ...t, seen })}
        </small>
        <footer>
          <button onClick={() => set(0)}>Reset</button>
          <button onClick={() => set(t.episodes)}>Finish all</button>
          <button className="primary" onClick={() => save(progress(t, seen))}>
            Save progress
          </button>
        </footer>
      </div>
    </Modal>
  );
}
function Statistics({ m, data, update }) {
  const percent = m.total ? Math.round((m.seen / m.total) * 100) : 0;
  const { time, genres, known } = viewingStats(m.watched);
  return (
    <section className="content cinema">
      <header>
        <div>
          <h1>Statistics</h1>
          <p>Your WatchVault library</p>
        </div>
        <HistoryButton {...{ data, update }} />
      </header>
      <Stats
        values={{
          "Total watched": m.watched.length,
          "In watchlist": m.queue.length,
          "Avg. personal rating": m.average,
          Favorites: m.favorites,
        }}
      />
      <div className="cinemaInsights">
        <article>
          <div className="eyebrow">Episode completion</div>
          <div
            className="completionRing"
            style={{ "--progress": percent + "%" }}
          >
            <strong>{percent}%</strong>
          </div>
          <p>
            {m.seen} of {m.total} episodes across watched series and anime
          </p>
        </article>
        <article>
          <div className="eyebrow">Estimated viewing time</div>
          <h2>{durationText(time)}</h2>
          <p>
            Based on current progress for {known} titles with runtime data.
            Rewatches aren’t counted twice.
          </p>
        </article>
        <article>
          <div className="eyebrow">Most watched genres</div>
          {genres.slice(0, 5).map(([g, count]) => (
            <div className="genreBar" key={g}>
              <header>
                <b>{g}</b>
                <small>{count}</small>
              </header>
              <div className="meter">
                <i style={{ width: (100 * count) / genres[0][1] + "%" }} />
              </div>
            </div>
          ))}
          {!genres.length && (
            <p>Add genres to watched titles to see your breakdown.</p>
          )}
        </article>
      </div>
      <h3>Viewing status</h3>
      <Stats values={m.byStatus} />
      <h3>Library by format</h3>
      <Stats values={m.byFormat} />
      <h3>Watchlist priority</h3>
      <Stats values={m.byPriority} />
    </section>
  );
}
function Spotlight({ t, advanceTitle, plan, next, previous, count, random }) {
  const queue = t.collection === "Watchlist";
  return (
    <div className="spotlight">
      <div className="backdropArt">
        {t.poster ? (
          <img alt="" src={t.poster} />
        ) : (
          <Artwork variant={variantFor(t)} />
        )}
      </div>
      <div className="heroInfo">
        <div className="eyebrow">
          <Clapperboard />
          {queue
            ? random
              ? "Tonight’s pick"
              : "From your watchlist"
            : "Continue watching"}
        </div>
        <h2>{t.name}</h2>
        <div className="filmFacts">
          {[
            t.format,
            t.year,
            t.genre,
            t.runtime && durationText(t.runtime),
            !queue && position(t),
          ]
            .filter(Boolean)
            .join("   ·   ")}
        </div>
        {t.synopsis && <p>{t.synopsis}</p>}
        <div className="line wrap">
          <button className="primary" onClick={() => advanceTitle(t)}>
            <CheckCircle2 />
            {t.format === "Movie" ? "Mark watched" : "Log " + position(t)}
          </button>
          <button className="outline" onClick={() => plan(t)}>
            <CalendarPlus />
            Schedule
          </button>
        </div>
      </div>
      {count > 1 && (
        <div className="line carousel">
          <Icon label="Previous pick" icon={ChevronLeft} onClick={previous} />
          <Icon label="Next pick" icon={ChevronRight} onClick={next} />
        </div>
      )}
    </div>
  );
}
function LibraryCard({ t, openTitle, save, plan, track }) {
  const queue = t.collection === "Watchlist",
    movie = t.format === "Movie";
  return (
    <article>
      <div className="coverWrap">
        <button
          className="coverButton"
          aria-label={"Edit " + t.name}
          onClick={() => openTitle(t)}
        >
          <Poster t={t} />
        </button>
        <Icon
          icon={Heart}
          label={"Favorite " + t.name}
          aria-pressed={t.favorite}
          onClick={() => save({ ...t, favorite: !t.favorite })}
        />
        {t.rating > 0 && (
          <span className="score">
            <Star />
            {t.rating}
          </span>
        )}
      </div>
      <div className="detailsFilm">
        <button className="filmName" onClick={() => openTitle(t)}>
          {t.name}
        </button>
        <small>{[t.format, t.year, t.genre].filter(Boolean).join(" · ")}</small>
        <div className="statusFilm">
          <i
            className={
              queue
                ? t.priority.toLowerCase()
                : t.status === "Completed"
                  ? "complete"
                  : ""
            }
          />
          {queue ? t.priority + " priority" : t.status}
        </div>
        {t.shelf && (
          <small className="shelfLabel">
            <Layers3 />
            {t.shelf}
          </small>
        )}
      </div>
      <div className="mediaTools">
        {!queue && !movie && (
          <div className="meter">
            <i style={{ width: (100 * t.seen) / t.episodes + "%" }} />
          </div>
        )}
        <div className="line">
          {queue ? (
            <button
              className="moveTitle"
              onClick={() => save(movie ? advance(t) : progress(t, 0))}
            >
              Move to watched
              <ArrowRight />
            </button>
          ) : movie ? (
            <button
              className="moveTitle"
              onClick={() =>
                save(
                  t.seen ? { ...t, seen: 0, status: "Rewatching" } : advance(t),
                )
              }
            >
              {t.seen ? (
                <>
                  <RotateCcw />
                  Rewatch
                </>
              ) : (
                <>
                  <Check />
                  Mark watched
                </>
              )}
            </button>
          ) : (
            <button
              disabled={t.seen === t.episodes}
              className="moveTitle"
              onClick={() => save(advance(t))}
            >
              {t.seen}/{t.episodes} episodes <Plus />
            </button>
          )}
          {!movie && !queue && (
            <Icon
              label={"Episodes for " + t.name}
              icon={Layers3}
              onClick={() => track(t)}
            />
          )}
          <Icon
            icon={CalendarPlus}
            label={"Schedule " + t.name}
            onClick={() => plan(t)}
          />
        </div>
      </div>
    </article>
  );
}
export function Vault({
  data,
  page,
  update,
  go,
  editEvent,
  openTitle,
  logMedia,
}) {
  const [filters, set] = useState({}),
    [grid, layout] = useState(true),
    [tracking, track] = useState(null),
    [choice, pick] = useState(""),
    [random, shuffle] = useState(false);
  const { titles } = data,
    m = metrics(titles);
  if (page === "Statistics") return <Statistics {...{ m, data, update }} />;
  const home = page === "WatchVault",
    watched = page === "Watched";
  const items = home ? titles : watched ? m.watched : m.queue;
  const list = filterLibrary(items, { ...filters, watched });
  const available = m.watched.filter(
    (t) => ["Watching", "Rewatching"].includes(t.status) && t.seen < t.episodes,
  );
  const features = watched
    ? available
    : home
      ? [...available, ...m.queue]
      : m.queue;
  const hero = features.find((t) => t.id === choice) || features[0];
  function shift(n) {
    shuffle(!home);
    pick(
      features[(features.indexOf(hero) + features.length + n) % features.length]
        .id,
    );
  }
  function surprise() {
    const queue = m.queue.filter((t) => t !== hero);
    pick(
      queue.length
        ? queue[Math.floor(Math.random() * queue.length)].id
        : m.queue[0].id,
    );
    shuffle(true);
  }
  function plan(t) {
    const now = new Date(),
      start = 19 * 60;
    editEvent({
      title:
        "Watch " + t.name + (t.format === "Movie" ? "" : " · " + position(t)),
      date: key(add(now, now.getHours() >= 19 ? 1 : 0)),
      start,
      end: start + (t.runtime || (t.format === "Movie" ? 120 : 45)),
      type: "Personal",
      notes: "",
      alert: 15,
      repeat: "Never",
    });
  }
  const addTitle = () =>
    openTitle(blankTitle(home ? data.prefs.collection : page));
  function save(t) {
    if (logMedia(t)) track(null);
  }
  const field = (k) => ({
    value: filters[k] || "",
    onChange: (e) => set({ ...filters, [k]: e.target.value }),
  });
  const shelfOptions = shelves(items);
  const filtered = Object.entries(filters).some(
    ([k, v]) => k !== "sort" && !!v,
  );
  return (
    <section className="content cinema">
      <header className="wrap">
        <div>
          <h1>{watched ? "Watched collection" : page}</h1>
          <p>
            {home
              ? titles.length +
                " titles · " +
                available.length +
                " in progress · " +
                m.favorites +
                " favorites"
              : items.length +
                " titles · " +
                items.filter((t) =>
                  watched ? t.status === "Completed" : t.priority === "High",
                ).length +
                (watched ? " completed" : " high priority") +
                " · " +
                items.filter((t) => t.favorite).length +
                " favorites"}
          </p>
        </div>
        <div className="line wrap">
          {home && <HistoryButton {...{ data, update }} />}
          {!watched && m.queue.length > 0 && (
            <button className="outline" onClick={surprise}>
              <Shuffle />
              Pick for me
            </button>
          )}
          <button className="primary" onClick={addTitle}>
            <Plus />
            Add title
          </button>
        </div>
      </header>
      {(home || random) && hero && (
        <Spotlight
          t={hero}
          random={random}
          count={features.length}
          previous={() => shift(-1)}
          next={() => shift(1)}
          advanceTitle={(t) => save(advance(t))}
          plan={plan}
        />
      )}
      {home && (
        <div className="vaultTabs">
          {[
            [Film, "Watched", m.watched.length],
            [Bookmark, "Watchlist", m.queue.length],
            [
              BarChart3,
              "Statistics",
              m.average === "—" ? "—" : m.average + " / 10",
            ],
          ].map(([I, label, value]) => (
            <button key={label} onClick={() => go(label)}>
              <I />
              {label}
              <b>{value}</b>
              <ChevronRight />
            </button>
          ))}
        </div>
      )}
      {!items.length ? (
        <div className="emptyCinema">
          <div className="splashCovers">
            {samples()
              .slice(0, 3)
              .map((t) => (
                <Poster t={t} key={t.id} />
              ))}
          </div>
          <div>
            <div className="eyebrow">Personal library</div>
            <h2>What’s on your screen?</h2>
            <p>
              Collect movies, series and anime. Track each season, plan a movie
              night or save a review.
            </p>
            <div className="line wrap">
              <button className="primary" onClick={addTitle}>
                <Plus />
                Add your first title
              </button>
              <button
                className="outline"
                onClick={() =>
                  update({
                    titles: [
                      ...titles,
                      ...samples().filter(
                        (t) => !titles.some((v) => v.id === t.id),
                      ),
                    ],
                  })
                }
              >
                <Library />
                Load sample library
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <header className="wrap libraryHead">
            <h2>
              {home ? "Your library" : watched ? "Collection" : "Up next"}{" "}
              <small>{list.length}</small>
            </h2>
            <div className="line wrap">
              <Select
                aria-label="Sort titles"
                options={[
                  "Recently updated",
                  "Title A–Z",
                  "Top rated",
                  "Year",
                  "Shortest",
                  "Priority",
                  "Progress",
                ]}
                value={filters.sort || "Recently updated"}
                onChange={(e) => set({ ...filters, sort: e.target.value })}
              />
              <div className="switcher">
                <Icon
                  icon={LayoutGrid}
                  label="Grid view"
                  onClick={() => layout(true)}
                  aria-pressed={grid}
                />
                <Icon
                  icon={List}
                  label="List view"
                  onClick={() => layout(false)}
                  aria-pressed={!grid}
                />
              </div>
            </div>
          </header>
          <div className="line wrap workFilters cinemaFilters">
            <div className="finder">
              <Search />
              <input
                aria-label="Search titles"
                type="search"
                placeholder="Search titles, genres, notes…"
                {...field("query")}
              />
            </div>
            <select aria-label="Format" {...field("format")}>
              <option value="">All types</option>
              {formats.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            {shelfOptions.length > 0 && (
              <select aria-label="Shelf" {...field("shelf")}>
                <option value="">All shelves</option>
                {shelfOptions.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            )}
            {!home && (
              <select
                aria-label={watched ? "Status" : "Priority"}
                {...field("level")}
              >
                <option value="">
                  All {watched ? "statuses" : "priorities"}
                </option>
                {(watched ? statuses : priorities).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            )}
            <button
              className="outline"
              aria-label="Favorites only"
              aria-pressed={!!filters.favorites}
              onClick={() => set({ ...filters, favorites: !filters.favorites })}
            >
              <Heart />
              Favorites
            </button>
            {filtered && <button onClick={() => set({})}>Clear filters</button>}
          </div>
          {!list.length && (
            <article>
              <h3>No matching titles</h3>
              <p>Try a different search or filter.</p>
            </article>
          )}
          <div className={grid ? "media" : "list"}>
            {list.map((t) => (
              <LibraryCard
                key={t.id}
                {...{ t, plan, track, save, openTitle }}
              />
            ))}
          </div>
          {home && titles.some((t) => t.sample) && (
            <div className="line demoLine">
              Sample library enabled
              <button
                onClick={() => {
                  if (confirm("Remove untouched sample titles?"))
                    update({ titles: titles.filter((t) => !t.sample) });
                }}
              >
                Clear sample titles
              </button>
            </div>
          )}
        </>
      )}
      {tracking && (
        <SeasonDialog t={tracking} close={() => track(null)} save={save} />
      )}
    </section>
  );
}
