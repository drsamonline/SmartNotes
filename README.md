<div align="center">

# 🗒️ SmartNote Scheduler

![Screenshot](docs/shot.png)
**AI-powered notes · reminders · scheduling — write in plain English and it files itself.**

[![Landing page](https://img.shields.io/badge/%F0%9F%8C%90_Landing_page-drsamonline.github.io%2FSmartNotes-d97706?style=flat-square)](https://drsamonline.github.io/SmartNotes/)
[![All projects](https://img.shields.io/badge/All%20projects-hub-d97706?style=flat-square)](https://drsamonline.github.io/)
[![Demo](https://img.shields.io/badge/%E2%96%B6_Demo_%26_screens-illustrative_walkthrough-d97706?style=flat-square)](https://drsamonline.github.io/SmartNotes/#demo)
[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm_Noncommercial_1.0.0-d97706?style=flat-square)](./LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.0-d97706?style=flat-square)](./CHANGELOG.md)
[![React 19](https://img.shields.io/badge/React-19-d97706?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![tRPC 11](https://img.shields.io/badge/tRPC-11-d97706?style=flat-square)](https://trpc.io)
[![Stars](https://img.shields.io/github/stars/drsamonline/SmartNotes?style=flat-square&color=d97706&label=stars)](https://github.com/drsamonline/SmartNotes/stargazers)

An AI-powered note capture, categorisation and reminder scheduling app with a
brutalist UI. Write notes in plain natural language — SmartNote uses an LLM to
automatically classify them, detect priority, generate a title, and extract
dates/times ("tomorrow at 3pm") so nothing slips through the cracks.

**🌐 [Landing page](https://drsamonline.github.io/SmartNotes/)** &nbsp;·&nbsp; **▶ [Demo & screens](https://drsamonline.github.io/SmartNotes/#demo)** &nbsp;·&nbsp; **[Source](https://github.com/drsamonline/SmartNotes)**

</div>

---

- **License:** PolyForm Noncommercial — see [LICENSE](./LICENSE)
- **Version:** 1.0.0
- **Portable apps (planned):** Windows `.exe` + Linux portable builds —
  design in [docs/PORTABLE_APPS.md](./docs/PORTABLE_APPS.md)

## Features

- 🤖 **AI note analysis** — automatic categorization into _Tasks, Deadlines,
  Schedule, Thoughts, Learning_, priority detection (Low/Medium/High), title
  generation, and natural-language date/time extraction.
- ⏰ **Reminder scheduling** — reminders fire 1 hour before a deadline or
  scheduled time via a durable heartbeat endpoint (`POST
/api/scheduled/process-reminders`). They follow the note: moving a date moves
  its reminder, an event inside the last hour is reminded at once, completing a
  note cancels its reminder, and reopening it re-arms it.
- 🔔 **Multi-channel notifications** — push notifications (Manus owner
  notification API) and optional email delivery through a provider-neutral
  webhook. Every delivery attempt is logged as `sent`, `failed`, or `skipped`.
- 🔍 **Search & filtering** — full-text search over titles/content, category
  tabs, "hide completed" toggle, and sorting by date, priority, or category.
- 📊 **Dashboard stats** — totals, completed, pending, and overdue counts with
  per-category summaries and overdue highlighting.
- 💾 **Backup & export** — JSON backup export/import, CSV and Markdown exports,
  and reusable filter presets.
- 🎨 **Brutalist design system** — black background, oversized condensed white
  typography, red divider accents; fully responsive with mobile navigation.

## Tech Stack

| Layer    | Technology                                                        |
| -------- | ----------------------------------------------------------------- |
| Frontend | React 19, Vite 7, Wouter, TanStack Query, tRPC client             |
| UI       | Tailwind CSS 4, Radix UI (shadcn/ui), Framer Motion, Lucide icons |
| Backend  | Node.js, Express, tRPC 11                                         |
| Database | MySQL via Drizzle ORM + drizzle-kit migrations                    |
| Auth     | Manus OAuth (session cookie `app_session_id`, JWT via `jose`)     |
| AI       | LLM invoked through the platform forge API                        |
| Testing  | Vitest                                                            |
| Packages | pnpm (workspace uses patched `wouter` via `patches/`)             |

## Project Structure

```
├── client/              # React SPA (pages, components, hooks, contexts)
│   └── src/
│       ├── pages/       # Home, CategoryView, SearchPage, NotificationHistory, Settings
│       ├── components/  # DashboardLayout, NoteFilters, ui/ (shadcn primitives)
│       └── contexts/    # ThemeContext
├── server/              # Express + tRPC backend
│   ├── _core/           # Framework: trpc, oauth, llm, notification, heartbeat, env
│   ├── notes.router.ts  # Notes CRUD, search, stats, backup, notification history
│   ├── ai.ts            # LLM categorization / priority / date-time extraction
│   ├── notifications.ts # Reminder processing and delivery logging
│   ├── db.ts            # Drizzle data access layer
│   └── *.test.ts        # Vitest suites
├── shared/              # Code shared between client and server
├── drizzle/             # Schema and SQL migrations
├── patches/             # pnpm dependency patches
├── vite.config.ts       # Client build config
└── vitest.config.ts     # Test runner config
```

## Getting Started

### Prerequisites

- Node.js ≥ 20
- pnpm (`packageManager: pnpm@10.4.1`)
- A MySQL-compatible database (e.g. TiDB/MySQL 8)

### Installation

```bash
pnpm install
```

### Environment Variables

Copy your values into a `.env` file in the project root:

| Variable                 | Required | Description                                       |
| ------------------------ | -------- | ------------------------------------------------- |
| `DATABASE_URL`           | ✅       | MySQL connection string                           |
| `JWT_SECRET`             | ✅       | Secret used to sign session cookies               |
| `OAUTH_SERVER_URL`       | ✅       | Manus OAuth server base URL                       |
| `VITE_APP_ID`            | ✅       | Application identifier                            |
| `OWNER_OPEN_ID`          |          | Open ID of the app owner (target of push notices) |
| `BUILT_IN_FORGE_API_URL` |          | Platform LLM/forge API endpoint                   |
| `BUILT_IN_FORGE_API_KEY` |          | Forge API key                                     |
| `EMAIL_WEBHOOK_URL`      |          | Webhook endpoint for outbound email delivery      |
| `EMAIL_WEBHOOK_API_KEY`  |          | Optional bearer key for the email webhook         |

Email delivery is optional: if `EMAIL_WEBHOOK_URL` is not configured, email
deliveries are recorded as **skipped** in the notification history rather than
failing silently.

### Run

```bash
# Development (tsx watch on server + Vite HMR on client)
pnpm dev

# Type check
pnpm check

# Tests
pnpm test

# Production build & start
pnpm build
pnpm start
```

### Database Migrations

```bash
pnpm db:push   # drizzle-kit generate && drizzle-kit migrate
```

## API Overview

All APIs are served under `/api/trpc` (tRPC) plus a few REST endpoints.

### tRPC routers

- **`system`** — health/system info.
- **`auth.me`**, **`auth.logout`** — session user and cookie logout.
- **`notes.*`** (protected unless noted):
  - `create` — create a note (AI analysis runs automatically)
  - `list`, `get`, `listByCategory`, `search`
  - `update`, `updateNote`, `toggleComplete`, `delete`
  - `stats` — dashboard metrics
  - `notificationHistory` — recent delivery log
  - `importBackup` — bulk restore from exported JSON

### REST endpoints

- `POST /api/oauth/callback` — OAuth code exchange, sets session cookie.
- `POST /api/scheduled/process-reminders` — processes due reminders. Wire this
  to a durable scheduler (see below).

## Data Model

- **users** — Manus OAuth identity (`openId` unique), role, profile.
- **notes** — `userId`, `title`, `content`, `category` (enum of the 5
  categories), `priority` (Low/Medium/High), `dueDate`, `scheduledDate`,
  `isCompleted`. Indexed on `(userId, category)`, `(userId, dueDate)`,
  `(userId, scheduledDate)`.
- **reminders** — `noteId` (cascade delete), `reminderTime`,
  `notificationType` (push/email/both), `isSent`.
- **notificationLogs** — per-channel delivery record: `channel` (push/email),
  `status` (sent/failed/skipped), title, content, error.

See `drizzle/schema.ts` for the authoritative definition.

## Production Reminder Setup

Reminders are processed by an external durable scheduler calling:

```
POST /api/scheduled/process-reminders
```

After deployment, create a **one-minute Heartbeat job** targeting that endpoint.
Failed/skipped-only reminders stay pending and will be retried once the email
provider is configured.

## Testing

```bash
pnpm test
```

Vitest suites cover AI parsing fallbacks, auth/logout cookie handling, note
export/import round-trips, templates, preferences, and reminder delivery
(sent/failed/skipped states).

## Known QA Notes

- Chromium smoke checks passed at 1280px and 375px (dashboard, category,
  search, alert history views).
- Firefox/Safari checks are recommended post-deployment (not available in the
  development sandbox).

## 📚 Documentation Set

| Document                                                        | Purpose                                                   |
| --------------------------------------------------------------- | --------------------------------------------------------- |
| [README.md](./README.md)                                        | This file — overview, setup, usage                        |
| [LICENSE](./LICENSE)                                            | PolyForm Noncommercial license                            |
| [CHANGELOG.md](./CHANGELOG.md)                                  | Release history                                           |
| [CONTRIBUTING.md](./CONTRIBUTING.md)                            | Development workflow & guidelines                         |
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)                  | System design deep dive                                   |
| [docs/API.md](./docs/API.md)                                    | tRPC + REST API reference                                 |
| [docs/DATABASE.md](./docs/DATABASE.md)                          | Schema & migrations                                       |
| ⭐ [docs/ENHANCEMENTS.md](./docs/ENHANCEMENTS.md)               | **50 non-bloat enhancements backlog**                     |
| ⭐ [docs/PORTABLE_APPS.md](./docs/PORTABLE_APPS.md)             | **Windows `.exe` + Linux portable app design (RFC)**      |
| ⭐ [docs/IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) | **Staged delivery plan (Stages 0–5) with go/no-go gates** |
| [todo.md](./todo.md)                                            | Project task tracker                                      |

## 📄 License

Distributed under the **PolyForm Noncommercial License 1.0.0** — see [LICENSE](./LICENSE) for details.

---

<div align="center">

Made with 🖤 and a brutalist streak · **© 2026 SmartNote Scheduler contributors**

</div>

<!-- support:sweep -->

## Support

|                 |                                                                                                                             |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- |
| UPI (India)     | `drsohilboi@ybl` — payee Dr Sohil Momin, open amount, or scan [the QR](docs/assets/upi-qr.svg)                              |
| GitHub Sponsors | [github.com/sponsors/drsamonline](https://github.com/sponsors/drsamonline)                                                  |
| Ko-fi           | [ko-fi.com/matneo](https://ko-fi.com/matneo)                                                                                |
| PayPal          | [paypal.me/drsohilmomin](https://paypal.me/drsohilmomin?locale.x=en_GB&country.x=IN)                                        |
| My books        | [Amazon author store](https://www.amazon.com/stores/author/B08ZT331LY/allbooks?ccs_id=aed72b9f-71d9-41dc-adee-e9368a317acc) |
| More apps       | [drsamonline.github.io](https://drsamonline.github.io/)                                                                     |
| Email           | [sohilmomin2000@gmail.com](mailto:sohilmomin2000@gmail.com)                                                                 |
