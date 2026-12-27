# Unified Desktop · Preservation checklist

Evidence comes from six screenshots, including a separate planner widget. The earlier estimate of 55 mixed controls, summaries and described behavior. Use this checklist to verify coverage before claiming a working feature count. All runtime checks below are pending. Use synthetic data.

| Screen | Evidence | Test before and after upgrade |
|---|---|---|
| Planner | Month arrows, selected date, live time and date | Cross December into January and return. Select the 26th and check the editor date and day summary. |
| Planner | Today, next seven days and up next | Seed past, today, tomorrow and eight days out. Check ordering and the week boundary. |
| Planner | What, date, time, type, reminder, repeat and notes | Save an exam with notes and a 15-minute reminder. Reopen and compare every field. |
| Planner | Coming up, search, All, Exams & Deadlines, Pending | Add an ordinary event and an exam. Verify search and each filter separately and together. |
| Planner | Tray reminder instructions | Minimize to tray. Observe reminder delivery and check canceled items stay silent. |
| Planner | Expenses tab and Excel expenses label | Inspect the actual grid and supported files. Record a transaction and check persistence. Formulas and XLSX support remain unknown. |
| Planner | Timetable OFF and paused class alerts | Toggle class alerts and verify the widget mirrors the state. Check general reminders independently. |
| Planner | Backup, Restore, Light / dark | Determine backup scope on a disposable profile. Compare planner theme with global settings. |
| Widget | Time, date, timetable state, coming up, Open app and close | Change an event, reopen the app from the widget and close the widget. Verify the app remains usable. |
| WatchVault | Add Title, Watched, Watchlist, Favorites, Total Titles, Recently Updated | Add a film, series and anime. Change one rating and check recent order, totals and favorites. |
| WatchVault | Six sample entries offered, SQLite described | On a blank test profile, load samples, restart and check persistence. Inspect actual storage before planning migrations. |
| Watched | Total, Completed, Favorites, type/status filters, search and layout switch | Search by title, genre and note. Combine filters and switch grid/list. Compare results and summary counts. |
| Watchlist | High Priority, Favorites, type/priority filters, search and layouts | Add high, medium and low priorities. Check each filter and ensure favorites survive a move to Watched. |
| Statistics | Watched, Watchlist, average personal rating and favorites | Record two ratings and leave one unrated. Document averaging rules and compare with the displayed value. |
| Statistics | Episode progress, Completed, Watching, Rewatching and On Hold | Use a series at episode 3 of 10. Check progress and each status change. Confirm empty totals remain readable. |
| Statistics | Movies, Series, Anime and three priority levels | Compare each breakdown against the corresponding filtered library. |
| Settings | Dark, Light, System and six accent colors | Check violet, teal, blue, emerald, amber and pink on both themes. Restart and verify persistence. |
| Settings | Default collection and Reset Preferences | Switch default collection, restart and reset preferences. Confirm stored titles and schedules survive. |

## Evidence to capture during implementation

For each row record the application version, disposable fixture, observed original result, upgraded result and any defect. Mark unavailable tests as pending. Keep personal data out of screenshots and logs.
