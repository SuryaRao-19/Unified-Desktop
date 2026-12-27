# Unified Desktop 2 · Alpha 14 + 15

Combined version 2.0.0-alpha.15 for local use. The release connects a note to a task, a focus session and a weekly review.

## Upgrade from Alpha 13

1. Save **Settings → Backup** and a separate **Journal → Encrypted backup**. Keep both archives and the journal credentials safe.
2. Quit Alpha 13 from the tray. Extract the full Windows x64 ZIP to a new folder.
3. Launch **Unified.exe** under the same Windows account. Check your existing calendar, expenses and journal before continuing. Avoid editing the upgraded profile with an older build.

The build is unsigned. Its application files were tested in Chromium and Linux Electron. Windows execution, notifications and tray behavior still need a Windows check. Original pre-rebuild database formats are unverified.

## Alpha 14 · Notes desk

1. **Capture** — Use New note on Dashboard or Ctrl + Shift + N. Choose Blank, Meeting, Study, Plan or Reading. Save here keeps the current screen open.
2. **Organize** — Name a folder, add comma-separated tags and choose a color. Search with words or #tags. Pin useful notes to Dashboard. Use Trash to restore or permanently delete a note.
3. **Write** — Autosave locally. Select text and use Ctrl + B or Ctrl + I to add Markdown marks. Ctrl + Enter opens Preview. Check off items without leaving Preview.
4. **Connect** — Link related notes. Open a reference from either direction. Import a UTF-8 text or Markdown file of up to 100,000 characters, or download a Markdown copy of a note. The preview supports a limited set of formatting marks.
5. **Act** — Write a line beginning with `- [ ] `. Choose To tasks, select lines, set a project and deadline, and optionally add them to the focus queue. An arrow marks each converted line. Tasks are independent copies.

## Alpha 15 · Focus studio

6. **Choose a rhythm** — Use Classic, Deep work, Sprint or Single. Save custom routines with 1–180 work minutes, 1–60 break minutes and 1–12 rounds. The last routine started in the studio is remembered.
7. **Plan a queue** — Choose open tasks, reorder them and select a row to focus on. Completing a session leaves task completion under your control.
8. **Focus** — Start, pause or resume a round. Breaks and later rounds wait for you. Skip a break if desired. Stopping early discards the unfinished interval. Running timers count wall time even when the computer sleeps.
9. **Set the scene** — Try Dunes with changing light or select another scene. Set dashboard and studio artwork independently. Use Immerse to hide navigation and Escape to return. Customize can open directly to Notes desk or Focus studio.
10. **Review** — Set a daily target, browse seven-day periods, filter sessions by project and export daily minutes and recorded session counts as CSV. Earlier versions contributed daily minutes only. Clear all details removes session records across all dates while retaining daily totals.

## Privacy

Notes, including trash, focus history with task and project titles, and workspace backups are **unencrypted**. Pinned notes appear on Dashboard. Active notes appear in Quick search. Markdown and CSV exports are ordinary files. Use Journal for sensitive writing. Its encrypted backup remains separate. Clearing details in the app does not modify previously exported files.

---

## Previous releases

# Unified Desktop 2 · Alpha 12 + 13

Version 2.0.0-alpha.13 combines ten phases in one local desktop release. Projects and Weekly review are available from the sidebar, Quick search and the startup menu in Customize.

## Safe upgrade from Alpha 11

Save Settings → Backup and a separate Journal → Encrypted backup. Keep the journal credentials somewhere safe. Quit Alpha 11 through the tray menu. Extract the full Alpha 13 ZIP into a different folder and launch Unified.exe under the same Windows account. Check your existing profile before editing. Keep your backups and avoid running the two versions together. An older version might reject newer profile fields.

The Windows x64 build is unsigned. Native Windows operation and Windows Hello require device testing. No independent security audit has been performed. Project names, goals, milestones, financial data and workspace backups are ordinary unencrypted data. Store private writing in the locked journal.

## Alpha 12 · Dashboard and projects

1. **Dashboard.** Terraces changes its light with the local clock. It is the starting scene for new profiles. In Customize, choose Terraces, Harbor, Valley, Lake or Quiet. Existing choices are preserved. Review week opens the new activity page.
2. **Appearance.** Try Blossom for a warm light theme or Fjord for a deep teal theme. Nine presets work with the existing font, density, accent and reduced motion settings. The dashboard header and project task rows adapt to narrow windows.
3. **Projects.** Every existing project name on a task becomes a group automatically. Unassigned tasks appear under Inbox. Create a project with an outcome, color and target date. Rename it to move the associated tasks together. Search by name or outcome, switch between list and cards, and sort by progress, remaining time, overdue count or target date. Pinned projects appear first and can also appear on the dashboard.
4. **Milestones.** Add dated checkpoints, edit their names and dates, mark them complete and revisit them from the project timeline. Task completion drives the percentage. Estimated remaining time excludes completed tasks. Archiving hides a project from the active list and dashboard while retaining its tasks and reminders. Restore it from Archived.
5. **Scheduling.** Explore fourteen days at a time. A numbered cell opens the day's deadlines, linked blocks, milestones and targets. Select Schedule project to preview a seven-day plan for open tasks without existing blocks. The preview uses Week planner rules, flags late placements, and allows exclusions. Review the suggestions before booking. The calendar offers immediate undo. Project targets and milestones do not automatically create appointments.

## Alpha 13 · Weekly review

6. **Weekly activity.** Review Monday through Sunday. Choose a date or navigate by week. Set weekly targets for completed tasks, focus minutes and habit check-ins. Copy the prior week's goals or clear individual values. Goals are saved per week in the regular profile.
7. **Day details.** Select a bar to inspect calendar items, tasks completed that day, scheduled habits, focus minutes and WatchVault progress. Open day takes you to the calendar. Booked time counts overlapping minutes once, clips overnight events at midnight and excludes all-day labels. Future bookings are included. Completed focus sessions and explicitly logged viewing progress count toward the totals.
8. **Comparisons.** Select a metric to compare the full selected week with the previous week. The current week can be incomplete. The eight-week trend runs through the selected week. Select any point's label to open its daily breakdown. Reopening or deleting tasks changes the live completion totals. Spending is hidden by default and includes refunds. Daily spending bars use absolute heights with signed labels.
9. **Carry forward.** Select unfinished tasks due through the week ending Sunday and pick a date in the next week. Only selected deadlines move. Existing calendar blocks stay where they were. Undo is available briefly after the change. Repeating tasks keep their recurrence rules.
10. **Export.** CSV contains seven daily summaries. Excel adds the prior week and a comparison worksheet with differences and targets. Choose financial totals separately in the export dialog. Both files are unencrypted. Entry text, journal metadata, task names, project names and viewing titles are excluded. These reports are summaries. Use Settings and Journal for restorable backups.

---

# Previous releases

# Unified Desktop 2 · Alpha 10 + 11

Version 2.0.0-alpha.11 combines both releases. On Alpha 9, save Settings → Backup and Journal → Encrypted backup separately. Quit through the tray, extract the new Windows x64 ZIP into a different folder and launch Unified.exe. Use the same Windows account. Check both sets of data before making changes. Avoid opening the updated profile with older builds.

## Alpha 10 · Expenses

1. **Ledger and imports.** Save common filter sets and sort orders across months. Under Statement, select a CSV with Date, Description and signed Amount or separate Debit and Credit. Pick the date order and payment account. Check duplicates and signs before appending. Positive signed amounts count as income. The app has no live bank connection.
2. **Receipts and shared expenses.** Use a row's paperclip for a receipt. English OCR runs locally. Check the suggested total before accepting it. Enter one person's share and mark it settled when paid. Enter the refund separately in the ledger. Receipts, accounts and spreadsheets are in the ordinary unencrypted profile and JSON backup. Store those files privately.
3. **Accounts and transfers.** Create a bank, wallet, cash or credit card account named exactly like the Payment field. Supply the balance before the earliest linked row. Negative card balances represent debt. Card statement snapshots use the closing date. Transfers affect balances without counting twice in reports.
4. **Planning and analysis.** Track savings toward a target, estimate fixed-rate loan payments and review scheduled net cash flow for 30 days including overdue commitments. Update paid instalments manually. Avoid recording future payments twice in Bills, loans and the ledger. Net worth covers linked accounts less remaining loan principal. Goals are earmarked funds. Reports group visible transactions by category, payment or month and flag expenses at least three times the prior category median after three prior expenses.
5. **Workbooks.** Create multiple sheets with a frozen header and first column. Start blank or copy up to 998 filtered ledger rows as an independent snapshot. Double-click or press F2, paste tabular values, drag the corner down to adjust references and highlight numbers above a threshold. Try =B2-C2, =SUM(B2:B6)*0.1, =IF(C2>B2,"Over","OK") or =XLOOKUP("Travel",A2:A6,B2:B6). Also supported are COUNT, COUNTIF, SUMIF, MIN, MAX, AVERAGE and exact LOOKUP. The grid spans A1 to Z999. References stay within one sheet. XLSX export contains calculated values. Ledger import reads the first worksheet. INR ledger totals use paise. Workbook arithmetic uses floating point.

## Alpha 11 · Private journal

6. **Notebooks.** Use New entry to write several times on one day or create a notebook by typing its name. All notebooks share the same vault password. Filter the history by notebook. Use the date's entry selector to revisit another note.
7. **Writing.** Switch between rich and plain text. Try headings, emphasis, quotes, lists, focus mode, a reading font and an emotion alongside mood. Simple formatting is stored as text markup. Wait for Saved · Encrypted before leaving.
8. **Attachments.** Drop a photo, small PDF or audio file into Private attachments. Photos are compressed. For audio and PDF use files up to 900 KB. Voice notes stop after 60 seconds. The combined media limit is roughly 1.8 MB before encoding. Local storage can fill earlier. If a file dialog triggers the focus lock, use drag and drop. Exported individual files are decrypted.
9. **Reflection.** Open Year in review to see monthly activity, words, unique days, favorites and past entries from the same date. Private insights and search stay in the unlocked journal.
10. **Protection and export.** Ctrl + Shift + L locks immediately. Generate a recovery key after entering your current password. Store it offline separately and create a fresh encrypted archive. Anyone with the code and archive can recover that version. Regenerating the code, resetting or changing the password rotates keys. Generate a new recovery key after a password change. Older backups retain their prior credentials. Without a password or matching recovery code, there is no reset.

Windows Hello is an experimental extra local consent prompt available when generating a recovery key on Windows. It uses Windows PowerShell and Windows user verification. It still requires your password. It does not bind encryption keys to hardware. A local profile change can bypass the extra prompt. Keep it off unless you have a working recovery key and backup. Recovery or restoring an archive clears the prompt.

Use Private exports for an encrypted full archive or a password-protected PDF of text and metadata in a date range. PDF uses standard Latin fonts. Keep the archive for media, emoji and other scripts. The security design has no independent audit. Evaluate with sample data. The Windows build is unsigned and native Windows behavior needs device testing.


---

# Earlier release notes

# Unified Desktop 2 · Alpha 8 + 9

One combined release, version 2.0.0-alpha.9. Use the Windows x64 package or build from source. All ten phases run locally. No provider account is needed.

## Before opening the new build

1. In Alpha 7, use Settings → Backup to export your ordinary profile. It contains private financial and scheduling information in plain JSON. Store it securely.
2. In the locked Journal screen, export a separate encrypted journal backup. Keep the password safe.
3. Quit Alpha 7 through the tray menu. Extract the entire Alpha 9 Windows ZIP to a new writable folder and open Unified.exe. Leave the DLLs and resources in place.
4. On the same Windows account the new app uses the existing Unified Desktop 2 Alpha profile. Check the calendar and unlock your diary. Avoid using older builds to edit this profile after the upgrade.

The ZIP is unsigned. Windows may warn about the publisher. Testing on Linux Electron covers the desktop logic. Windows shell integration and notification delivery need a native Windows check. Original pre-rebuild database migration remains unverified.

## Phase 1 · Interface

Updated calendar typography, day headers, event blocks, dialog surfaces and transitions. Settings → Appearance offers three type treatments, two densities and reduced motion. Focus view hides the sidebar. Use Ctrl + Shift + F to toggle, or Escape to leave.

## Phase 2 · Appearance presets

Choose Porcelain, Sage, Sandstone, Glacier, Midnight, Graphite or OLED. Each sets its own surfaces, borders, text and accent. Accent color allows an override. Light, Dark and System switch back to the standard theme system. Reset preferences keeps your records.

## Phase 3 · Dashboard

Drag a card by the dotted handle on its header onto another card, including across rows. Customize offers arrow controls, visibility and widths. Schedule and Tasks use Half or Full. Summary cards also support Small. Available columns depend on window size. Valley changes at 5 AM, 10 AM, 5 PM and 8 PM local time. Harbor, Lake and Quiet remain available.

## Phase 4 · Calendar

The top strip shows the ISO week of the selected date and total occupied time in the visible grid. A day with overlaps contributes its occupied minutes once. The workload bars use eight hours as a full bar. Click an overlap warning to inspect the first affected day.

Press J or choose the month heading to jump to a date. Y opens the year heatmap. Select a day to drill down. Display controls the height of each hour, shading outside planner hours, workload bars and a second clock. The second clock uses the selected date for offset changes, with −1 or +1 for a different day. Stored appointments stay in local time.

## Phase 5 · Local phrase entry

Use Q in Calendar or Ctrl + Shift + E anywhere in the app. Review the result before saving. Examples include

- Dentist tomorrow at 4 PM
- Coffee at 3pm tomorrow
- Walk in 30 minutes for 20m
- Team review every other Monday 9am-10am remind 5m #Work @ Studio
- Flight 2027-05-12 from 11pm to 1am
- Birthday tomorrow all day yearly

Use explicit times such as 14:00 or 2pm. Optional modifiers follow the order repeat, reminder, #calendar, @location. The parser uses English patterns. In Calendar a missing date uses the selected day. Global capture uses today.

## Phase 6 · Task scheduling

B toggles the task tray. Drag a task to a time slot, or choose the task to review a suggestion. Save to create a linked block. Its deadline is independent. Reschedule missed appears for unfinished tasks with a single elapsed timed block. Review the proposed times and apply together, then use Undo if needed. No openings means the old booking stays in place.

Display → Calendar overlays can show open task deadlines and the next due date of each active bill. Select a chip to review the task or bills. Overlays leave availability unchanged and stay outside calendar exports.

## Phase 7 · Universal search

Ctrl + K searches tasks and steps, calendar events and locations, WatchVault, habits, transactions, bills, pages and actions. Type a date as YYYY-MM-DD to jump directly, a timed phrase to review an event, or a new task title to create it. Use the category filters, arrows and Enter. Private journal entries are excluded.

## Phase 8 · Scheduling and recurrence

Find time uses a seven-day window with adjustable working hours, duration, weekends and breaks. Hidden timed bookings still occupy time. When a new event overlaps another, the editor suggests later gaps on the same day when possible. Check the entire series separately for future conflicts.

Use Yearly or Custom days and set a repeat interval from 1 to 99. Weeks start on Monday. Custom days must include the start weekday. Missing dates such as February 29 in a non-leap year are skipped. Choose This occurrence, This and following, or Entire series when applicable. Restoring a skipped date keeps any separately edited copy.

## Phase 9 · Desktop interaction

Right-click a timed block or press Shift + F10 on it to duplicate, copy to next week or save a template. Templates include notes and location and create independent one-time drafts. Alt-drag a same-day timed event to duplicate it. Use the tray to open quick search. The optional Ctrl + Shift + Space global shortcut is stored locally on that device and works while the desktop app is running if the OS makes it available.

## Phase 10 · Verification

The source includes logic tests, browser workflows, desktop smoke checks, an Alpha 7 upgrade and restart test, and the Windows packaging helper. See STATUS for validation scope. This sprint retains manual ICS exchange. Live Google and Outlook synchronization, cloud accounts, and named-zone ICS import are outside the ten phases.

# Unified Desktop · Alpha 7

## 1 · Dashboard and appearance
Choose Harbor, Lake or Quiet under Dashboard → Customize. The illustrated scenes adapt to light and dark modes. Pick the cards you want to see and hide the habit strip if you use the dashboard in public. The sidebar now groups personal tools and workspace tools. Use Ctrl+K to jump between pages.

## 2 · Seven-day planning
Open Week planner, select unscheduled tasks, set your work hours, weekend preference and breaks, then preview. Choose balanced days or earliest openings. Review late tasks or disable scheduling past deadlines. The capacity chart accounts for proposed work and breaks. Move or remove suggestions before booking. Use Undo immediately after booking to reverse the batch.

The planner uses timed calendar events, including hidden calendars and overnight portions. It keeps each task in a single block. All-day labels do not reserve hours. A preview is temporary until booked. This is a local scheduler and does not require a cloud account.

## 3 · Habits
Create a daily target on selected weekdays. Log progress from the dashboard or Habits, correct earlier check-ins and review the month by habit. Scheduled days count toward streaks. Skipped weekdays are neutral. Archive a habit to pause it while preserving its history. Habit names and history are part of the ordinary unencrypted profile.

## 4 · Category limits
Select a month in Expenses and open Limits. Add caps for individual categories and compare the total with your monthly budget. The dashboard highlights categories at or above 80%. Refunds reduce category spending. Copy last month's limits without replacing this month's custom amounts. Use Undo or Redo to correct changes. Limits are advisory and never prevent a transaction.

## 5 · Private journal insights
Unlock Journal and open Private insights. Review monthly writing days, word counts, moods and favorites. Filter by tag or open a day to edit it. The report is calculated in memory from unlocked entries. Lock now closes the report and hides its contents. Keep a separate encrypted journal backup and protect your password.

## 6 · Release and upgrade
Before upgrading, export the ordinary profile in Settings and an encrypted journal backup from the locked Journal screen. Quit Alpha 6 from the tray, extract the full Alpha 7 ZIP into a new folder and run Unified.exe. Both releases share a profile. Avoid saving with older versions after upgrading.

The Windows x64 package is unsigned. Release checks use Chromium and Linux Electron with synthetic profiles. Native Windows behavior still needs verification. Migration from the original pre-rebuild database is unverified.

# Unified Desktop · Alpha 6 upgrade checklist

## Phase 1 · Bills
- [x] Add weekly, monthly and yearly schedules in Expenses → Bills.
- [x] Edit, pause, resume or remove schedules. Highlight overdue bills on Dashboard.
- [x] Confirm a payment date before creating a ledger row. Advance the schedule and support Undo and Redo together.

Mark paid records an expense only. No payment is sent. Pausing retains the due date. Edit it to skip missed installments. A short month uses its last day and retains the preferred date for later months.

## Phase 2 · Monthly insights
- [x] Compare net spending with the previous month and calculate balance and savings rate.
- [x] Show the largest spending categories, unpaid installments and remaining budget after commitments.

Insights covers the selected month, or the current month in All dates. Filters on the transaction table do not affect this report. Commitments include unpaid dates in that month only. Overdue bills from earlier months appear in Bills.

## Phase 3 · Calendar file refresh
- [x] Preview additions, detect duplicates, and offer optional updates for matching event IDs.
- [x] Retain events missing from the incoming file and allow Undo after import.

Use Calendar → Import calendar. Choose a trusted .ics file up to 3 MB. Select any existing events you want to replace. New events have reminders off. Export schedule still creates independent local appointments. This is a manual exchange without live provider sync. Supported entries use local or UTC times at minute precision, or a single all-day date. Timed entries require an end within 24 hours. Recurring rules, named zones, cancellations and unsupported entries are skipped. Review the skipped count.

## Phase 4 · Dashboard
- [x] Reorder cards within the daily and summary rows using Customize.
- [x] Persist compact layout, card choices and order. Open due bills directly from Expenses on the dashboard.

## Phase 5 · Release checks
- [x] Exercise the Alpha 5 upgrade and restart with a disposable Linux Electron profile.
- [x] Check the unit and Chromium workflows and validate the release archives.

Native Windows execution and publisher signing remain outstanding. Back up the ordinary profile and encrypted journal separately before upgrading.


# Unified Desktop 2.0 · Upgrade plan

The first release should let someone plan a week, record spending and write privately about their day while keeping their class schedule and WatchVault history intact.

## Alpha 5 update

- [x] Record new viewings, rewatch totals and known runtime with searchable monthly history.
- [x] Add dashboard transaction entry for expenses, refunds and income.

## Alpha 3 and 4 update

- [x] Connect a personalized dashboard, quick search, calendar, spending summary, journal shortcut and WatchVault.
- [x] Add projects, checklist steps, recurring tasks, priority, bulk changes, saved board view and calendar time blocking.
- [x] Track completed focus sessions, synchronize the live countdown with the widget and show seven days of activity.
- [x] Add local poster imports, offline cover illustrations, manual metadata, shelves, episode tracking and watchlist picks.
- [x] Test a disposable profile through the Alpha 2 to Alpha 4 upgrade and restart.
- [ ] Next, test Windows notifications, tray behavior, sleep and scaling on Windows hardware. Consider an optional metadata provider.

## Alpha 2 update

This iteration delivered scheduling, diary and expense improvements on top of the clean rebuild. The original audit and migration steps are deferred. See [STATUS.md](STATUS.md) for actual implementation, partial milestones and tests. The criteria below remain release goals.

## Working in 20–30 minute blocks

Each numbered phase spans several blocks. Each checkbox describes one proposed block, with the actual duration depending on the existing code. Start with the first available item, implement a small end-to-end change, verify it, record the result and continue directly. If a check fails, fix it or document the exact dependency and move to an independent item. Carry unfinished checks forward. Never mark a feature complete from a screenshot alone.

| Time in a typical block | Work |
|---|---|
| 0–4 min | Reproduce the current behavior and choose a check that would catch a regression |
| 4–19 min | Implement the workflow, including empty and error states |
| 19–26 min | Exercise it with sample data, restart where relevant and fix regressions |
| 26–30 min | Record files changed, checks run, remaining risk and the next action |

## 1 · Preserve the current app

- [x] Map the six screenshots and floating widget to the regression checklist in BASELINE.md.
- [ ] Inspect source, manifests, storage adapters and packaging. Run the existing build and tests. Record exact commands and versions.
- [ ] Create a disposable profile with a recurring exam, paused class alerts, expenses, an in-progress series and a high-priority movie. Back it up and restore into a second profile.
- [ ] Compare record IDs, times, totals, progress and preferences after restart. Document which data the existing backup includes and how to roll back.

Exit when the original runs reproducibly and a copy of its data can be recovered. Source access is required for live checks. Keep original user data untouched.

## 2 · A quieter desktop

- [x] Build one collapsible sidebar. Keep Calendar first, followed by Finance, Journal and WatchVault. Nest Timetable under Calendar and Watched, Watchlist and Statistics under WatchVault. Keep Settings and Widget accessible.
- [x] Establish a soft white canvas (#FAFAF9), white surfaces, deep charcoal text (#202124) and restrained violet selection (#6546C5). Keep all six accent choices and dark/system modes. Use text or icons alongside status colors.
- [x] Replace the permanent event form with a contextual editor. Keep the selected date visible. Escape dismisses without saving and restores keyboard focus.
- [ ] Test the screenshot-sized 1225 × 810 window, a narrow window and 150% scaling. Check keyboard navigation, readable contrast and a single primary scroll area.

Exit when toggling themes and collapsing navigation preserve the active view, selection and saved preferences.

## 3 · Calendar and academic scheduling

- [x] Build a time-based week with Today, previous/next, mini month, current-time line and all-day row. Preserve the existing month view and add day and agenda views.
- [x] Create, edit and remove events with start/end times, type, notes and reminders. Support dragging, resizing, keyboard alternatives and undo. Show overlaps side by side.
- [ ] Handle recurring events and exceptions. Offer single-occurrence and series edits. Check month boundaries, overnight events and time-zone changes.
- [ ] Integrate timetable classes, exams, deadlines and pending filters. Keep class alerts independently pausable. Verify reminder delivery from the tray and after sleep.
- [ ] Synchronize the widget and upcoming summaries with edits, cancellations and changed reminder times.

Exit when moving one recurring exam leaves the series intact, updates the widget and fires exactly one intended reminder with class alerts paused.

## 4 · Private daily journal

- [ ] Define the privacy boundary, recovery options and limits of device protection. Use a maintained encryption library and a password-derived key to protect a random vault key. Review the design before using real entries.
- [ ] Build first-time setup, unlock, manual lock, inactivity lock and lock on system sleep. Explain what losing the password and recovery material means.
- [x] Build a date browser, calm writing surface, mood selector and encrypted autosave. Handle failed saves explicitly. Support search only inside the unlocked journal.
- [ ] Protect titles, text, dates, moods and attachments. Keep diary content out of global search, widgets, logs, notifications, crash reports and unencrypted backups.
- [ ] Test wrong passwords, tampered entries, recovery, password changes, interrupted writes and encrypted backup restoration using synthetic entries.

Exit when an independent review and tests confirm the privacy design. Verify a unique test phrase is absent from persisted plaintext, including temporary files. A lock-screen mockup alone cannot satisfy this phase.

## 5 · Spreadsheet finance

- [ ] Map existing expense fields and import a disposable copy. Preserve precision using currency-aware minor units. Keep currency configurable.
- [ ] Implement inline editing, arrow keys, Tab, Enter, rectangular selection, multi-cell paste and undo. Preview invalid rows before committing a paste.
- [ ] Add sortable and filterable columns, monthly sheets, categories, payment methods and totals. Support SUM, AVERAGE and SUMIF through a restricted formula engine.
- [ ] Add income, budgets and recurring payments. Link reminders to bills without recording a payment until confirmed.
- [ ] Round-trip CSV and XLSX with dates and currency. Handle formula-like text safely. Explain unsupported workbook features before import.

Exit when three expenses of 250, 1500 and 2450 total 4200, undo restores the previous balance and export/reimport preserves the amounts without duplicates.

## 6 · WatchVault and viewing history

- [x] Replace the large welcome banner with Continue Watching and Recently Updated for returning users. Keep manual entry, sample data and a useful empty state.
- [x] Preserve movies, series and anime, both collection views, all filters, notes, priorities, favorites and default collection.
- [x] Add season navigation and quick episode updates. Keep artwork optional and provide an offline fallback.
- [ ] Reconcile statistics with the library after status changes, rewatching and moving a title between collections.

Exit when an in-progress series survives restart with its rating and progress, a watchlist item moves once and all counts agree.

## 7 · Daily overview and desktop integration

- [x] Compose Today from the existing calendar, next class, monthly spending and current series. Let users hide financial and entertainment cards.
- [ ] Add quick actions for creating an event, logging an expense, opening the locked journal and advancing an episode.
- [ ] Make the widget compact and resizable. Keep clock, timetable status, next event and Open App. Respect privacy settings and avoid duplicate reminders.
- [ ] Check startup, tray behavior, multiple displays, scaling and resume on Windows.

Exit when one calendar change appears consistently in Today, Calendar and the widget without exposing journal contents.

## 8 · Migration and release

- [ ] Test upgrades against copies of older profiles. Preflight free space, back up, migrate transactionally and verify rollback after an interrupted upgrade.
- [ ] Run the complete baseline and new workflow tests. Check accessibility, offline use, large collections and cold startup.
- [ ] Build the Windows package using the verified project toolchain. Test clean install, upgrade, restart, backup, restore and uninstall behavior on a disposable Windows system.
- [ ] Record supported versions, test evidence, remaining defects and recovery instructions.

Exit when preservation, privacy and installation checks pass on the target desktop. Keep release publication separate.

## Later options

After the core workflows pass, evaluate Google Calendar sync, natural-language scheduling, Tasks, Notes, Focus, habit tracking and online media discovery. These are proposals. Avoid making them prerequisites for local scheduling, writing or expense entry.
