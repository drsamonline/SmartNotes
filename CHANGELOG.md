## Unreleased

- **`smartnote-scheduler` is folded in, and retired.** This app was held in two
  repositories: this one, and `drsamonline/smartnote-scheduler` — an earlier build, last
  pushed on 2026-11-11, 757 KB against this tree's 110 MB. Of its 161 files, everything
  but one had already been superseded here: `server/db.ts` by `server/db/` (with the
  SQLite driver and schema), `.prettierrc` by `.prettierrc.json`, and its three
  screenshots and guide by `docs/`.

  The exception is `client/src/lib/offlinePreview.ts`: a keyword classifier that names a
  note's category, priority and time locally, so the compose box can show a review while
  the model is unreachable. It is ported here with its test
  (`server/offlinePreview.test.ts`, 3 assertions, all passing), and it is **not yet
  wired into the compose box** — said plainly rather than implied, because a utility
  nothing calls is not a feature. The old repository's user guide was not carried over:
  it documents the earlier build's MySQL-and-tRPC shape, and a guide that describes
  software that no longer exists is worse than no guide.

- **The type check runs now, and it covers the tests too.** `npm run check`
  (`tsc --noEmit`) was in `package.json` from the beginning and no workflow ever ran
  it, so a type error shipped for as long as no test happened to execute the line it
  was on. `.github/workflows/test.yml` gained a `typecheck` job alongside the suite.

  Turning the check on was not a one-line change, and what it found is the reason it
  was worth doing:

  1. **Five errors on `main`, invisible until now.** Four were `TS2802` — spreading
     `String.prototype.matchAll(...)` — because `tsconfig.json` never set `target`, so
     `tsc` compiled as ES5 while the app actually runs on Node 22. The config now says
     `"target": "ES2022"`, which is what was already true at runtime. The fifth was a
     real one: `server/noteBackup.test.ts` declared its fixture's `category` and
     `priority` as `string`, so the test would have accepted a category the schema
     rejects. It is now `satisfies BackupNote`.
  2. **The 10 test files were excluded from the type check.** `tsconfig.json` carried
     `"**/*.test.ts"` in `exclude`, so the files most likely to drift from the code
     they test were the one part of the tree a type check would never see. Removing it
     is what surfaced the fifth error above. Proven both ways: a deliberate
     `const brokenTest: string = 42` in a test file is **0 errors** under the old
     config and **1 error** under the new one.
  3. **A check that inspects nothing still exits 0.** The job asserts the file count
     (`--listFiles`, 1892 files today) before it trusts the exit code, the same rule the
     test job applies to a zero-test suite. `--ignore-scripts` is used in this job
     because a type check reads `.d.ts` files and never loads a native binding, so
     `better-sqlite3` need not be compiled to prove the types.

  **Proof:** `npm run check` green over 1892 files; a type error injected in app code
  and another in a test file each turn the job red (step exit 2, error printed, count
  asserted); the suite is unchanged at 70 passed / 9 skipped locally, and the DB
  contract file needs the native build only the runner has.

- **The tests now run on every push, not just on one machine.** This repository had
  **79 passing tests across 10 files and no CI at all** — `.github/workflows/` held only
  `FUNDING.yml` — so every one of them guarded a developer's laptop and nothing guarded
  the code. The suite was already node-environment and mocked its own store, so the only
  real obstacle was `better-sqlite3`, a native module the Forge cycle sandbox cannot
  build and a GitHub runner can. `.github/workflows/test.yml` now runs the suite on push
  to `main`, on every pull request and on dispatch, in about 36 seconds.

  Two things the workflow itself found, both of which had been invisible:

  1. **A clean machine could not install this repository at all.** `npm ci` fails
     `ERESOLVE`: the lockfile (v3) holds a peer conflict no strict install can resolve —
     `@builder.io/vite-plugin-jsx-loc@0.1.1` declares `vite: ^4 || ^5` while the project
     is on `vite: ^7.1.7`. The tree was only ever installed with legacy resolution and
     nothing recorded that, so `npm ci --legacy-peer-deps` is now pinned with the reason
     written next to it.
  2. **A zero-test suite cannot report success.** The job greps vitest's own summary and
     fails with an explicit error if no test passed, so a broken include glob is a red
     build rather than a green light that checked nothing. That guard's first version was
     itself wrong — vitest colours the summary and the escapes sit between `Tests` and the
     count, so it failed a fully green run — and it now strips ANSI before matching,
     verified against the real escape sequence.

- **A reminder now follows the note it belongs to.** The one-hour rule was written out
  twice — in `create` and in `importBackup` — and missing from `update`, so the reminder
  was fixed at the moment of creation: moving a deadline to tomorrow still fired the
  reminder for the old time and never for the new one, and a note written less than an
  hour before its deadline (or edited into that window) was given **no reminder at all**,
  because the computed time was already past and the code simply skipped it. The rule now
  lives once, in `server/reminders.ts`: `planReminder()` decides (no date → none, completed
  → none, event already past → none, event inside the lead window → remind **now**), and
  `syncNoteReminder()` makes the stored rows match it — idempotently, so re-saving a note
  cannot re-arm a reminder that has already fired. `create`, `importBackup`, `update` and
  `toggleComplete` all call it: moving a date moves the reminder, removing a date clears
  it, completing a note silences it and un-completing re-arms it. `server/reminders.test.ts`
  (11 tests) and `server/notes.reminderWiring.test.ts` (6 tests) — the second runs the real
  tRPC router, and 4 of its 6 tests are red on the previous code.

- **A damaged backup file imports the notes it can, and says what it could not.**
  The browser importer validated the file with a hand-written filter that was weaker than the
  server's zod schema, so one note with a title over 255 characters, an empty body, or a
  date-only `dueDate` made the server reject the **whole batch** — and the page showed nothing.
  The shape now lives once, in `shared/noteBackup.ts`, and both the router and the importer use
  it: long titles are cut to the column width, `2026-10-10` is rewritten as the ISO datetime the
  server demands, unreadable dates become `null`, and anything genuinely unimportable is counted
  and named in the message instead of disappearing. A file over the 500-note limit now imports
  500 and says how many were left out, rather than being refused outright. `server/noteBackup.test.ts`
  (9 tests) asserts that every note the importer returns is a note the router accepts, and fails
  if the schema is ever declared twice again.

## 1.0.1 — 2026-10-25

- **Licence: PolyForm Noncommercial 1.0.0.** Every repository now carries the canonical text
  from polyformproject.org with the Required Notice line, and the four places a repo states
  its licence agree: LICENSE, the SPDX headers, the README and package.json.
- **The public demo is the app.** A build now fails if `docs/play/index.html` is not the app,
  because a demo running older code is two code paths for one program.

<div align="center">

# 🔄 Changelog

**SmartNote Scheduler** — release history

*Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) · Versioning: [SemVer](https://semver.org/)*

</div>

---

## 📖 Versions

| Version | Date | Highlights |
|---|---|---|
| [1.1.0-unreleased](#-unreleased--planned) | — | Portable apps & enhancement roadmap (see [docs](./docs/IMPLEMENTATION_PLAN.md)) |
| [1.0.0](#-100--2026-10-07) | 2026-10-07 | First stable release |

---

## 💡 Unreleased / Planned

### Added *(planned — approved scope pending)*

- **Portable app deliverables**: Windows `.exe` and Linux portable/AppImage builds
  ([design RFC](./docs/PORTABLE_APPS.md), [staged plan](./docs/IMPLEMENTATION_PLAN.md)).
- Embedded SQLite driver for offline single-file deployments (dual-driver with MySQL).
- Recurring reminders, snooze presets, quiet hours and idempotent notification delivery.
- Tags, pinning, quick-capture palette mode, dark/light theme toggle.
- Full 50-item non-bloat enhancement backlog published in
  [docs/ENHANCEMENTS.md](./docs/ENHANCEMENTS.md).

---

## 🚀 [1.0.0] — 2026-10-07

First stable release of SmartNote Scheduler: an AI-powered note categorization
and reminder scheduling app with a brutalist design system.

### Added

#### Database & Schema
- `notes` table: id, userId, title, content, category, priority, dueDate,
  scheduledDate, isCompleted, createdAt, updatedAt.
- `reminders` table: id, noteId (cascade delete), reminderTime,
  notificationType, isSent, createdAt.
- `notificationLogs` table for delivery history with `sent` / `failed` /
  `skipped` statuses per channel (push/email).
- User-scoped indexes on `(userId, category)`, `(userId, dueDate)`,
  `(userId, scheduledDate)` plus reminder delivery indexes for query
  performance.
- Drizzle migrations (`drizzle/0000`–`0003`) and snapshot journal.

#### Backend — AI & Categorization
- LLM-based note categorization into Tasks, Deadlines, Schedule, Thoughts,
  Learning.
- LLM-based priority detection (Low / Medium / High) and concise title
  generation.
- Natural-language date/time extraction ("tomorrow at 3pm", "Friday at 10am").
- tRPC `notes` router: create, list, get, listByCategory, update, updateNote,
  delete, toggleComplete, search, stats, notificationHistory, importBackup.
- Reminder scheduling that triggers 1 hour before deadline/scheduled time.
- Reminder processing endpoint `POST /api/scheduled/process-reminders` driven
  by a durable platform heartbeat instead of an in-process timer.

#### Notifications
- Push notification delivery through the Manus owner notification API.
- Optional email delivery via provider-neutral webhook
  (`EMAIL_WEBHOOK_URL` / `EMAIL_WEBHOOK_API_KEY`).
- Notification history/log view with sent, failed, and skipped states;
  unconfigured channels are recorded as *skipped* rather than failing silently.
- Failed/skipped-only reminders remain pending so configuration issues are
  visible and retryable.

#### Frontend
- Brutalist design system: black background, oversized condensed white
  typography, red divider lines.
- Dashboard layout with sidebar showing all 5 categories with item counts.
- Category-specific views, quick-note input with auto-categorization feedback,
  color-coded category badges/tabs.
- Note cards with edit modal, delete confirmation, complete toggle, priority
  editing, and overdue indicator styling.
- Search page with title/content filtering, category tabs, hide-completed
  toggle, and sort options (date, priority, category).
- Stats widgets: total, completed, pending, overdue.
- Settings page: JSON backup export/import, CSV and Markdown exports with
  preview, and saved filter presets.
- Responsive mobile navigation (verified at 375px).

#### Testing & Quality
- Vitest suites for AI parsing/fallbacks, auth logout cookie handling, note
  export round-trips, templates, preferences, and notification delivery.
- Route-level client code splitting (largest JS chunk reduced to ~416 kB).

### Known Limitations
- Firefox and Safari cross-browser QA could not run in the development sandbox;
  perform those checks after deployment.
- The sandbox preview URL is not a durable production callback target; create a
  one-minute Heartbeat job against the deployed
  `POST /api/scheduled/process-reminders` endpoint.

[1.0.0]: https://github.com/your-org/smartnote-scheduler/releases/tag/v1.0.0

---

<div align="center">

*© 2026 SmartNote Scheduler contributors · PolyForm Noncommercial License 1.0.0*

</div>
