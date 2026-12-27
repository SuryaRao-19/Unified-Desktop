# Unified Desktop 2 · Alpha 16

Combined version 2.0.0-alpha.16. See ROADMAP for the ten-phase guide, keyboard controls, and examples. The dashboard, projects, weekly review, calendar, task board, weekly planner, habits, expense sheet, encrypted diary and WatchVault are local.

## Upgrade from Alpha 15

Make a profile backup in Settings and a separate encrypted backup from the locked Journal screen. Quit through the tray. Extract the new release to a separate folder. It uses the Alpha 15 profile on the same operating-system account. Keep the backups and avoid editing with older builds after saving new fields. The original application in the screenshots used an unverified format.

## Try the Windows x64 build

1. Extract the entire ZIP to a writable folder. Keep the DLLs, locales and resources beside the executable.
2. Open Unified.exe in the extracted folder. No Node installation is needed. This build is unsigned. Windows may show an unknown publisher warning. Use the source workflow below if your device requires signed applications.
3. New profiles open on Dashboard with a sample week and five example tasks. Choose **Clear examples** at the bottom to remove untouched examples. WatchVault has a separate optional library. Older profiles without a startup preference open on Calendar.
4. Closing the main window hides it in the tray when a tray is available. Use the tray menu to reopen it or quit completely. Reminders need the application running.

Tested in Linux Electron and Chromium. Windows execution, notifications, multi-monitor scaling and the Windows shell integration still need testing on a Windows device. No installer or update service is included.

## Current release

- In Settings, choose Lavender, Citrus, Lagoon, Espresso, Nebula or Pine alongside the original nine palettes.
- Under Import & export, choose Encrypted export to download a verified workspace file. Import data accepts encrypted and plain JSON. Check the counts before replacing your workspace. Encrypted workspace files require the file password. Settings → Backup still produces plain JSON.
- Journal writes now verify ciphertext before replacing the stored record. On the locked screen choose Protect a journal copy to download a separately encrypted file. Enter your current password and a different file password. Your existing recovery key cannot open this copy. After restoring this copy, use the file password to unlock and generate a new recovery key. Encrypted backup still copies your existing vault unchanged.
- Encryption of exported files leaves the local workspace outside Journal unencrypted. Both backup types are needed to transfer everything.

## Earlier releases

### Alpha 14 · Notes desk

1. **Capture** — Use New note on Dashboard or Ctrl + Shift + N. Choose Blank, Meeting, Study, Plan or Reading. Save here keeps the current screen open.
2. **Organize** — Name a folder, add comma-separated tags and choose a color. Search with words or #tags. Pin useful notes to Dashboard. Use Trash to restore or permanently delete a note.
3. **Write** — Autosave locally. Select text and use Ctrl + B or Ctrl + I to add Markdown marks. Ctrl + Enter opens Preview. Check off items without leaving Preview.
4. **Connect** — Link related notes. Open a reference from either direction. Import a UTF-8 text or Markdown file of up to 100,000 characters, or download a Markdown copy of a note. The preview supports a limited set of formatting marks.
5. **Act** — Write a line beginning with `- [ ] `. Choose To tasks, select lines, set a project and deadline, and optionally add them to the focus queue. An arrow marks each converted line. Tasks are independent copies.

### Alpha 15 · Focus studio

6. **Choose a rhythm** — Use Classic, Deep work, Sprint or Single. Save custom routines with 1–180 work minutes, 1–60 break minutes and 1–12 rounds. The last routine started in the studio is remembered.
7. **Plan a queue** — Choose open tasks, reorder them and select a row to focus on. Completing a session leaves task completion under your control.
8. **Focus** — Start, pause or resume a round. Breaks and later rounds wait for you. Skip a break if desired. Stopping early discards the unfinished interval. Running timers count wall time even when the computer sleeps.
9. **Set the scene** — Try Dunes with changing light or select another scene. Set dashboard and studio artwork independently. Use Immerse to hide navigation and Escape to return. Customize can open directly to Notes desk or Focus studio.
10. **Review** — Set a daily target, browse seven-day periods, filter sessions by project and export daily minutes and recorded session counts as CSV. Earlier versions contributed daily minutes only. Clear all details removes session records across all dates while retaining daily totals.

### Privacy

Notes, including trash, focus history with task and project titles, and workspace backups are **unencrypted**. Pinned notes appear on Dashboard. Active notes appear in Quick search. Markdown and CSV exports are ordinary files. Use Journal for sensitive writing. Its encrypted backup remains separate. Clearing details in the app does not modify previously exported files.

## Earlier features

### Dashboard and projects

1. **Dashboard.** Terraces changes its light with the local clock. It is the starting scene for new profiles. In Customize, choose Dunes, Terraces, Harbor, Valley, Lake or Quiet. Existing choices are preserved. Review week opens the new activity page.
2. **Appearance.** Try Blossom for a warm light theme or Fjord for a deep teal theme. Fifteen presets work with the existing font, density, accent and reduced motion settings. The dashboard header and project task rows adapt to narrow windows.
3. **Projects.** Every existing project name on a task becomes a group automatically. Unassigned tasks appear under Inbox. Create a project with an outcome, color and target date. Rename it to move the associated tasks together. Search by name or outcome, switch between list and cards, and sort by progress, remaining time, overdue count or target date. Pinned projects appear first and can also appear on the dashboard.
4. **Milestones.** Add dated checkpoints, edit their names and dates, mark them complete and revisit them from the project timeline. Task completion drives the percentage. Estimated remaining time excludes completed tasks. Archiving hides a project from the active list and dashboard while retaining its tasks and reminders. Restore it from Archived.
5. **Scheduling.** Explore fourteen days at a time. A numbered cell opens the day's deadlines, linked blocks, milestones and targets. Select Schedule project to preview a seven-day plan for open tasks without existing blocks. The preview uses Week planner rules, flags late placements, and allows exclusions. Review the suggestions before booking. The calendar offers immediate undo. Project targets and milestones do not automatically create appointments.

### Weekly review

6. **Weekly activity.** Review Monday through Sunday. Choose a date or navigate by week. Set weekly targets for completed tasks, focus minutes and habit check-ins. Copy the prior week's goals or clear individual values. Goals are saved per week in the regular profile.
7. **Day details.** Select a bar to inspect calendar items, tasks completed that day, scheduled habits, focus minutes and WatchVault progress. Open day takes you to the calendar. Booked time counts overlapping minutes once, clips overnight events at midnight and excludes all-day labels. Future bookings are included. Completed focus sessions and explicitly logged viewing progress count toward the totals.
8. **Comparisons.** Select a metric to compare the full selected week with the previous week. The current week can be incomplete. The eight-week trend runs through the selected week. Select any point's label to open its daily breakdown. Reopening or deleting tasks changes the live completion totals. Spending is hidden by default and includes refunds. Daily spending bars use absolute heights with signed labels.
9. **Carry forward.** Select unfinished tasks due through the week ending Sunday and pick a date in the next week. Only selected deadlines move. Existing calendar blocks stay where they were. Undo is available briefly after the change. Repeating tasks keep their recurrence rules.
10. **Export.** CSV contains seven daily summaries. Excel adds the prior week and a comparison worksheet with differences and targets. Choose financial totals separately in the export dialog. Both files are unencrypted. Entry text, journal metadata, task names, project names and viewing titles are excluded. These reports are summaries. Use Settings and Journal for restorable backups.

## Alpha 6 upgrade checklist

### Phase 1 · Bills
- [x] Add weekly, monthly and yearly schedules in Expenses → Bills.
- [x] Edit, pause, resume or remove schedules. Highlight overdue bills on Dashboard.
- [x] Confirm a payment date before creating a ledger row. Advance the schedule and support Undo and Redo together.

Mark paid records an expense only. No payment is sent. Pausing retains the due date. Edit it to skip missed installments. A short month uses its last day and retains the preferred date for later months.

### Phase 2 · Monthly insights
- [x] Compare net spending with the previous month and calculate balance and savings rate.
- [x] Show the largest spending categories, unpaid installments and remaining budget after commitments.

Insights covers the selected month, or the current month in All dates. Filters on the transaction table do not affect this report. Commitments include unpaid dates in that month only. Overdue bills from earlier months appear in Bills.

### Phase 3 · Calendar file refresh
- [x] Preview additions, detect duplicates, and offer optional updates for matching event IDs.
- [x] Retain events missing from the incoming file and allow Undo after import.

Use Calendar → Import calendar. Choose a trusted .ics file up to 3 MB. Select any existing events you want to replace. New events have reminders off. Export schedule still creates independent local appointments. This is a manual exchange without live provider sync. Supported entries use local or UTC times at minute precision, or a single all-day date. Timed entries require an end within 24 hours. Recurring rules, named zones, cancellations and unsupported entries are skipped. Review the skipped count.

### Phase 4 · Dashboard
- [x] Reorder cards within the daily and summary rows using Customize.
- [x] Persist compact layout, card choices and order. Open due bills directly from Expenses on the dashboard.

### Phase 5 · Release checks
- [x] Exercise the Alpha 5 upgrade and restart with a disposable Linux Electron profile.
- [x] Check the unit and Chromium workflows and validate the release archives.

Native Windows execution and publisher signing remain outstanding. Back up the ordinary profile and encrypted journal separately before upgrading.

## New in Alpha 5

On Dashboard, use the plus on Expenses to record a transaction. Choose Expense or Income. Negative expenses count as refunds. The amount, date, payment and category go straight to the same ledger. The dashboard shows net spending for this month.

Open Watch history from WatchVault or Statistics. Search by title and filter by month. New progress increases from the dashboard, library and episode tracker are recorded on the day you log them. Rewatches count again. Known runtime uses the minutes entered at the time. Updating several episodes at once logs one range. Editing metadata or changing progress in Edit title does not add a history entry. Old progress has no inferred dates.

Undo reverses a quick viewing update and its log together. Deleting a history entry leaves current progress alone. Deleting a title deletes its history. Settings backups contain viewing history in plain JSON. Restoring a pre-history backup clears the log.

## Dashboard and quick search

Use Customize to change the greeting, startup page and visible cards. Pick a date to review its events and due tasks. The arrows move a week at a time. Today also includes unfinished overdue work and tasks completed today. When there is room on the agenda, Book 30m suggests an available half-hour. The lower cards always refer to the current day, month and library. Spending is net of refunds. The Journal shortcut reveals no private entry data.

Press Ctrl + K to search page names, task titles, event names and WatchVault titles. Use the arrow keys and Enter to open a result. The journal is excluded. The regular profile, including task notes, is unencrypted.

## Tasks and focus

Quick entry creates a task due today, or an undated task in Unscheduled. New task opens the full editor. Add a project, estimate, priority, due date, notes and checklist. Press Enter to add each step. Use the list or drag cards between To do, In progress and Done in Board view. Keyboard users can change status in the editor. Upcoming covers the next seven days. Select lets you change dates, priority and project for visible selections or delete them together. The weekly report counts tasks by their current completion date. Reopening or deleting a task removes its contribution.

Daily, weekly and monthly tasks create a fresh occurrence on completion. The next due date is based on the previous due date or today for undated work. A shorter month clamps to its last day. Reopening the earlier task never creates a second successor. The new occurrence starts with unchecked steps and no booked time.

Use Set time or a suggested free slot to add a linked calendar block. A due date and a booked time are independent. Moving a block in Calendar leaves the deadline unchanged. Changing an estimate alone keeps existing booked time. Pick a new slot to resize. A linked block is a single appointment. Completing its task silences reminders. Deleting the event leaves the task, while deleting the task removes its linked block.

Start a focus timer from the dashboard, Tasks or a task row. The sidebar lets you pause, resume or stop. The widget mirrors the countdown. Active sessions use wall time, including sleep and time away from the app. A finished session adds its minutes to the local date when it ended. Stopping early discards the session. A timer never marks a task complete automatically.

## Calendar and timetable

Choose Day, 3 days, Work week (Monday–Friday), Week, Month, Year or Agenda. Day plan counts overlapping hours once, shows visible appointments and offers a 30-minute opening when possible. The itinerary panel is available above 700 px. Find time checks seven days with configurable working hours and breaks. Hidden timed events still reserve time. All-day events are informational.

Quick add recognizes a limited set of phrases locally. Try “Study tomorrow at 4pm for 90 min”, “Dentist Friday at 10:30am”, “Travel 2027-02-18 all day” or “Reading 19:00”. A time without a date uses the selected day. Review the result in the editor before saving.

Select All day for a date label. For overnight appointments, check Ends next day and set the end time. Intervals can span up to 24 hours. Open either portion of an overnight appointment to change it in the editor. Dragging is reserved for ordinary same-day blocks. Overlap warnings use the edited date, so they may miss future clashes in a recurring series. Repeat through is inclusive.

Export schedule saves visible events starting in the displayed date range to an unencrypted ICS file. Month uses the selected calendar month. Agenda exports all 31 days regardless of text search. Times are floating local times. Notes and locations are included. Recurrences become independent appointments, without alarms or continuous sync.

Click a time or drag over empty space to create an event. Drag a block to move it, or drag the bottom edge to resize. Drag edits on a recurring event affect only that occurrence. Open an event to select one occurrence, this and following, or the whole series. Undo is available briefly after a calendar change.

| Key | Action |
| --- | --- |
| C | Create event |
| Q / F | Quick add / Find time |
| T | Today |
| D / W / M / A | Day, week, month, agenda |
| Left / Right | Previous or next period |
| / | Search the agenda |
| Escape | Close the editor |

Click a day heading for the day view. The mini month changes the selected date. Agenda covers the next 31 days from the selection. Its summary counts start today. The timetable defaults to weekly classes. Pausing class alerts leaves exam reminders active. Times use the device's local time zone. The app can catch a delayed reminder within 15 minutes if the event has not started. Reminders while the app is completely closed are unsupported.

## Expenses

Select a period and choose Add row. Changes save when leaving a cell. Use Tab, Enter and arrow keys to navigate. Paste five tab-separated columns ordered Date (YYYY-MM-DD), Description, Category, Payment, Amount. Amounts are stored in paise. An optional sixth column, Kind, accepts Expense or Income. Legacy rows default to Expense. Negative values can record refunds. The undo and redo buttons track up to 40 changes during the current visit. Leaving Expenses clears this history.

New transaction records a payment, income or refund. Set budget assigns a limit to one month. All monthly expenses less refunds count toward the limit, independent of the current filters. The other cards follow the filtered rows. Category shares exclude categories whose refunds exceed spending. Select Trends to compare six months ending in the selected period.

Select rows to recategorize, duplicate or remove them together. CSV and XLSX imports append after confirmation, and identical rows are flagged. CSV export prefixes possible formulas with an apostrophe to keep them text. Use XLSX when text must round-trip exactly.

The calculator uses visible row numbers. When income rows are present, its default switches to =SUMIF(F:F,"Expense",E:E). A manually entered SUM includes all visible amounts. Try =SUM(E:E), =AVERAGE(E1:E3), =MAX(E:E), =MIN(E:E) or =SUMIF(C:C,"Food",E:E). The calculator is temporary and does not create formulas in cells. Import appends plain values from the first XLSX worksheet under 5 MB. Use trusted workbooks only. Excel export covers visible rows in the current sort order. Advanced Excel features, arbitrary formulas and other currencies are outside this alpha.

## Journal

The unlocked page includes a dated notebook, favorites, tags, templates, writing prompts, focus mode and a reading view. Enter comma-separated tags and search with #tag or words. Dates with entries have a dot below the number. Read renders a small set of Markdown-style marks (heading, bold, italic, quote and bullet). All text is rendered locally. Deleting an entry can be undone immediately until you edit, change days or leave.

Change password requires the current password and uses fresh encryption keys. A new encrypted record is verified before it replaces the current one. Export a fresh encrypted backup afterward. Previously exported backups still need their original password.

Use synthetic entries while evaluating this alpha. No independent security review has been performed. Create a unique passphrase of at least 12 characters. Create an optional recovery key in the unlocked journal. See ROADMAP for recovery, media and export precautions. The journal locks on navigation away, window blur, suspend, system lock and five minutes of inactivity. Wait for **Saved · Encrypted** before leaving. The app cannot recover an unsaved change if it is closed while saving or if local storage is full.

The diary stores multiple entries per day and optional mood, with private search after unlock. Web Crypto derives a wrapping key with PBKDF2-SHA256, a random salt and 600,000 iterations. A separate random AES-256-GCM key encrypts the entries together, including dates, moods, titles, tags and favorites. Each save uses a fresh random 96-bit IV. The encrypted record is kept in local storage in the desktop profile. This protects stored entries and exported ciphertext. It cannot protect an unlocked computer, a compromised process, screenshots, clipboard history, memory dumps or keyloggers. File sizes and backup timestamps may expose activity. The renderer must be trusted. The diary has browser storage limits and a shared media allowance.

To back up, lock the journal and select **Encrypted backup**. For recovery, use **Restore diary** and enter the backup password. Replacing an existing diary requires confirmation. Keep the password separate from the file.

## WatchVault

Add a movie, series or anime manually. Six fictional examples are available in an empty library. Edit a title by selecting its name or poster. The heart toggles favorites. Organize titles with a custom shelf, genres, priority, rating, director, runtime and review. Original illustrations work offline. Optional local JPEG, PNG and WebP files up to 10 MB are center-cropped to a 360 × 504 JPEG in the profile. No online lookup or streaming integration is included.

For series and anime, enter season lengths separated by commas, such as 8, 10, 12. The layers button opens the episode tracker. Select the last episode completed and save. Earlier episodes count as watched. Older titles use one season until you split their total. Use the spotlight, card or dashboard for one-step updates. Undo is available briefly. Pick for me suggests a watchlist title. Schedule opens a draft for 7 PM using the runtime, or a default of two hours for movies and 45 minutes for episodes. Scheduling leaves viewing progress unchanged.

Statistics use rated watched titles for averages and exclude movies from episode progress. Viewing time is an estimate from current progress and entered runtimes. Starting a rewatch resets current progress. Watch history records new viewing activity separately.

## Profiles and backup

The desktop app uses its own Unified Desktop 2 Alpha folder under the operating system's application data directory, typically %APPDATA% on Windows. It stores the ordinary profile as a record in unified-v2.sqlite. Settings → Backup exports notes, studio settings, the calendar, tasks, focus history, expenses, receipts, accounts, workbooks, recurring bills, monthly budgets, category limits, habits, week preferences, templates, WatchVault, poster images and preferences in plain JSON. Protect that file. Restore replaces the profile after validation and confirmation. A separate encrypted backup is required for the journal. Do not import original Unified Desktop files into this alpha.

Browser development uses local storage at the current origin, separate from desktop data. Clearing site data deletes local entries. Use a single editing window. No cloud sync or accounts are required.

## Develop from source

Use Node.js 24 and npm. Run from the project root.

```sh
npm ci
npm start
```

The first desktop launch may download the locked Electron binary from GitHub. For browser development, use npm run dev. For a production renderer build, use npm run build. ExcelJS loads only when needed. Node.js is unavailable to renderer scripts. An isolated preload exposes only profile and desktop actions.

| Command | Purpose |
| --- | --- |
| npm test | Unit tests for scheduling, tasks, timers, series, money, workbook round trips, profile validation and encryption |
| npm run smoke | Chromium workflows using Playwright. Set CHROMIUM to a local Chromium executable if needed. |
| npm run desktop-test | Rebuild and test Electron with a disposable profile on a graphical desktop |
| npm run windows | Build an unsigned x64 folder ZIP in release/ using Python 3 and curl |

For an upgrade test, run node tests/upgrade-desktop.cjs with the path to the Alpha 13 resources/app directory as its first argument. It creates an isolated synthetic profile. On headless Linux use xvfb-run -a npm run desktop-test. The Windows packaging helper checks the release SHA-256 against Electron's installed checksum manifest and reads back the executable header and app files. Packaging on Linux does not establish that Windows execution works.

See BASELINE.md for the original screenshot inventory, ROADMAP.md for the multi-phase plan and STATUS.md for this build's evidence and remaining work.
