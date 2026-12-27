# Alpha 16 · Rebuild status

Alpha 16 adds encrypted workspace transfer, independently password-protected diary copies and verified journal writes. See README for the six new palettes and transfer instructions.

This release adds Notes desk, Focus studio and Dunes artwork to Alpha 13. The original application was described by screenshots. Exact original feature parity and original database migration remain unverified. Alpha 13 and Alpha 15 share their own independent profile.

| Area | Implemented | Still to verify or develop |
| --- | --- | --- |
| Notes | Templates, local text import and Markdown export, links, folders, tags, preview, pins, trash and task conversion | Full Markdown rendering and version history |
| Focus studio | Custom rounds and breaks, queue, immersive scenes, daily targets and CSV history | Native OS distraction blocking |
| Dashboard | Pinned project links, six scenes, personalized greeting, startup choice, six movable and resizable cards, week navigation, free time, quick search | Multi-profile support |
| Projects | Timelines, milestones, target dates, pinning, archiving, planning previews and batch booking | Multi-user collaboration |
| Weekly review | Per-week goals, interactive comparisons, eight-week trends, deadline rollover and CSV and Excel summaries | Cross-device history |
| Tasks | Projects, list and board views, recurrence, checklist, bulk edits, completion report, focus sessions and linked calendar blocks | Dependencies, collaboration and full change history |
| Calendar | Seven layouts, task tray, due date overlays, secondary clock, templates, daily itinerary and occupied time, all-day and overnight appointments, recurrence end dates, exceptions, conflict hints, duration suggestions, quick add, snapshot ICS export and selective import, drag and resize for same-day events | Windows notification delivery and resume, per-event time zones, live provider sync and named-zone ICS import |
| Journal | Notebooks, rich text, encrypted media, recovery codes, encrypted PDF, annual memories, encrypted daily text, private titles and tags, moods, favorites, search, history, focus and reading modes, writing templates, entry deletion with immediate undo, password rotation and encrypted backup | Independent security review, storage exhaustion, microphone hardware and Windows consent |
| Expenses | Accounts, transfers, statement CSV, offline receipt OCR, splits, workbooks, loan projections, savings goals, reports, recurring bills, monthly insights, budgets, income, refunds, spending breakdown, six-month comparison, transaction entry, editable table, search, sort, filters, bulk actions, undo and redo, CSV and XLSX transfer, restricted formula calculator | Multiple currencies, automatic payments and advanced spreadsheet functions |
| Desktop | Separate SQLite profile, tray behavior, floating widget, preferences and six accent colors, fifteen palettes, optional global quick search, dark and system themes | Real Windows shell and multi-monitor checks, code signing and installer |
| WatchVault | Offline artwork, local posters, custom shelves, manual metadata, season progress, queue picks, scheduling, favorites, ratings, filters and statistics | Online metadata, non-sequential episodes and online history sync |

## Verification

- 107 Node tests covering notes, routines, scheduling, overlap and partial days, local date arithmetic, reminder calculations, ICS escaping, finance calculations, CSV, Excel round trips, journal integrity, tags, profile validation and WatchVault statistics.
- 92 prior Alpha 15 Chromium workflows covering the application's main interactions, including dashboard customization, task dragging, recurring tasks, bulk edits, linked events, focus recovery, local poster conversion, episode tracking, all-day export, overnight edits, free-time suggestions, day scheduling, private metadata and password rotation, spreadsheet operations, backup and restore.
- Linux Electron smoke test with a disposable profile for SQLite persistence, widget synchronization, close to tray, reopening and reading an encrypted diary entry after restart.
- Separate upgrade test with a synthetic Alpha 13 event, expense, account, workbook, six WatchVault titles and journal entry. After upgrading, the test adds a workspace note, focus target, scene, weekly goal, pinned project, milestone, palette choice, calendar scale, template, habit, category limit, task, board preference, episode update, bill schedule, budget and entry title and checks them again on restart.
- The Windows packaging helper verifies the locked Electron archive SHA-256, tests all ZIP entries and compares app files with the build.

The build emits warnings for the on-demand ExcelJS chunk size and compiler handling of client-only directives. The application is local and uses no server rendering. No Windows executable was launched here. The desktop code was exercised through Linux Electron. No independent security review was performed. Use test diary data while evaluating.

## Before upgrading

Back up ordinary data and the encrypted journal separately in Alpha 13, quit it using the tray menu, then extract and launch Alpha 15 in a different folder. Avoid editing Alpha 15 data in an older build. See README.md for data locations, shortcuts, formula syntax and known limitations.
