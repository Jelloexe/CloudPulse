# CloudPulse

**Real-time visibility into your cloud infrastructure.**

CloudPulse is a MERN-stack cloud infrastructure monitoring dashboard. Users register servers, watch CPU / memory / disk / network usage, browse historical analytics, get threshold-based alerts, resolve them and audit every action in an activity log.

> [!IMPORTANT]
> **CloudPulse is simulation-based.** All metrics are produced by a built-in simulation engine (`server/services/monitoringSimulator.js`) and stored in MongoDB with `isSimulated: true`. It does **not** connect to, or monitor, any real cloud server. The UI labels simulated data throughout.

## 1. Problem statement
Operations teams need a single place to see whether their servers are healthy, when resources cross safe limits and who changed what. CloudPulse demonstrates that product end-to-end (auth, multi-tenant data isolation, time-series storage, alerting, dashboards) without needing real infrastructure.

## 2. Features
- JWT authentication (register / login / profile / change password), bcrypt-hashed passwords, protected routes, expired-token handling
- Server management: add, edit, delete, search, filter by region / environment / status, detail page
- Simulation engine: periodic metrics per server, random outages and recovery, one scheduler per process, no overlapping cycles, clean shutdown
- Alert engine: warning/critical alerts from per-server thresholds, **de-duplicated** (service check + unique partial index), manual resolution
- Dashboard: totals, health score, CPU/memory/disk/network charts, server health table, recent alerts/activity, time range + server filter, last-updated timestamp
- Monitoring page: per-server or aggregate charts, preset or custom date range, avg/min/max, time-series table
- Activity log: registration, login, server create/update/delete, alert create/resolve, profile/password changes
- Settings: update name, change password, polling interval, default time range, compact tables, logout
- Responsive dark UI, collapsible sidebar (drawer on mobile), toasts, confirm dialogs, loading / empty / error states
- Configurable polling (`usePolling`) that pauses on hidden tabs, never overlaps requests and cleans up on unmount

## 3. Technologies
React 19 + Vite, Tailwind CSS 3, React Router, Axios, Recharts, Lucide icons · Node.js, Express 5, Mongoose, MongoDB · JWT, bcryptjs, Helmet, CORS, express-rate-limit · Node test runner + Supertest + mongodb-memory-server · Vitest + React Testing Library

> `bcryptjs` (pure JavaScript, same hashing algorithm) is used instead of native `bcrypt` to avoid node-gyp build failures on Windows.

## 4. Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React + Vite SPA] --> Ctx[AuthContext / Toasts]
    UI --> Poll[usePolling]
    Ctx --> API[Axios api.js<br/>JWT interceptor]
    Poll --> API
  end
  API -- "HTTPS / JSON" --> Express
  subgraph "Node.js process"
    Express[Express app<br/>helmet, cors, rate-limit] --> MW[auth + validate + error middleware]
    MW --> Ctrl[Controllers]
    Ctrl --> Svc[alertService / activityService]
    Sim[monitoringSimulator<br/>single scheduler] --> Svc
    Sim --> Gen[utils/generateMetrics]
  end
  Ctrl --> DB[(MongoDB)]
  Svc --> DB
  Sim --> DB
```

Request flow: the SPA calls `/api/*` with a Bearer token → `protect` middleware verifies the JWT and loads the user → validators check the body / ObjectIds → controllers always query with `owner: req.user._id` (other users' resources are indistinguishable from "not found") → JSON `{ success, data, pagination }`.
Simulation flow: every `SIMULATION_INTERVAL_MS` the scheduler walks every server, generates a metric (random walk from the previous snapshot), stores it, derives the status (`online` / `warning` / `offline`) and hands the metric to the alert engine.

```
CloudPulse/
├─ package.json            root scripts (install, dev, test, seed)
├─ .env.example            documented environment variables
├─ server/
│  ├─ config/db.js
│  ├─ controllers/         auth, server, metric, alert, dashboard, activity
│  ├─ middleware/          auth, error, validate
│  ├─ models/              User, Server, Metric, Alert, ActivityLog
│  ├─ routes/
│  ├─ services/            monitoringSimulator, alertService, activityService
│  ├─ utils/               generateMetrics, asyncHandler, query
│  ├─ scripts/seed.js      idempotent demo data (+ dev-memory-mongo.mjs)
│  ├─ tests/               node:test + supertest
│  ├─ app.js / server.js
│  └─ .env.example
└─ client/src/
   ├─ components/{layout,dashboard,servers,alerts,common}
   ├─ pages/               Login, Register, Dashboard, Servers, ServerDetails, Monitoring, Alerts, ActivityLogs, Settings, NotFound
   ├─ context/             AuthContext, ToastContext
   ├─ services/            api, auth, server, metric, alert
   ├─ hooks/               usePolling, useRefreshInterval
   └─ utils/formatters.js
```

## 5. Database design

| Collection | Key fields | Indexes |
|---|---|---|
| **users** | name, email (unique, lowercase), passwordHash (`select:false`), role, preferences{refreshInterval, defaultTimeRange, compactTables} | `email` unique |
| **servers** | name, hostname, region, environment, description, status, owner→User, thresholds{cpu,memory,disk,network}, lastMetricAt | `owner`, `owner+name`, `owner+status` |
| **metrics** | serverId→Server, cpu, memory, disk (0–100), networkIn/Out (≥0, Mbps), timestamp, isSimulated (default true) | **`serverId+timestamp(-1)`**, TTL 30 days on `timestamp` |
| **alerts** | serverId, owner, metricType, severity (warning/critical), message, value, threshold, status, resolvedAt, resolvedBy | `owner+status+createdAt`, **unique partial `serverId+metricType` where status=active** |
| **activitylogs** | userId, action, resourceType, resourceId, description, timestamp | `userId+timestamp(-1)` |

Severity rule: warning at the threshold; critical halfway between threshold and 100% (network: 125 % of threshold). A simulated outage raises a critical `availability` alert.

## 6. API documentation
All responses are JSON. Errors: `{ "success": false, "message": "...", "errors": ["..."] }`. Everything except register/login requires `Authorization: Bearer <token>`. List endpoints accept `page` and `limit` and return `pagination: { total, page, limit, pages }`.

| Method | Endpoint | Notes |
|---|---|---|
| POST | `/api/auth/register` | `{name,email,password}` → 201 `{token,user}`; 409 on duplicate email |
| POST | `/api/auth/login` | `{email,password}` → `{token,user}`; 401 generic message |
| GET | `/api/auth/me` | current user |
| PUT | `/api/auth/profile` | `{name?, preferences?}` |
| PUT | `/api/auth/change-password` | `{currentPassword,newPassword}` |
| GET | `/api/servers` | `search, region, environment, status, page, limit`; includes `latestMetric` and distinct `regions` |
| POST | `/api/servers` | `name, hostname, region, environment, description, thresholds` |
| GET / PUT / DELETE | `/api/servers/:id` | owner only; delete cascades metrics and alerts |
| GET | `/api/metrics/:serverId` | `range=15m\|1h\|6h\|24h\|7d` or `from`/`to` (ISO), `page`, `limit` (≤1000) → `data` (ascending), `summary` (avg/min/max), `simulated: true` |
| GET | `/api/metrics/:serverId/latest` | newest snapshot |
| GET | `/api/dashboard/stats` | counts, health score, servers with latest metric, recent alerts/activity, `lastUpdated` |
| GET | `/api/dashboard/metrics` | time-bucketed series across all servers (or `serverId`), `range` / `from` / `to` |
| GET | `/api/alerts` | `severity, status, serverId, metricType, from, to, page, limit` |
| GET | `/api/alerts/:id` | one alert with server info |
| PATCH | `/api/alerts/:id/resolve` | 409 if already resolved |
| GET | `/api/activity` | `action, resourceType, from, to, page, limit` |
| GET | `/api/health` | liveness probe |

## 7. Installation (Windows 11)
Prerequisites: Node.js 20+ and npm, MongoDB Community Server.

```powershell
git clone <your-repo-url> CloudPulse
cd CloudPulse
npm run install:all
Copy-Item server\.env.example server\.env      # then edit JWT_SECRET
Copy-Item client\.env.example client\.env
```

### MongoDB local setup
1. Install **MongoDB Community Server** from mongodb.com (choose *Run as a Service*).
2. Verify: `Get-Service MongoDB` shows `Running` (start with `net start MongoDB` in an admin shell if not).
3. CloudPulse connects to `mongodb://127.0.0.1:27017/cloudpulse`; the database and collections are created automatically.
4. No MongoDB installed? `cd server; node scripts/dev-memory-mongo.mjs` starts a throw-away in-memory instance on port 27017 (data is lost on exit; uses `mongodb-memory-server`, which downloads a MongoDB binary on first use).

### Environment configuration
`server/.env` (see `.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| PORT | 5000 | API port |
| MONGO_URI | mongodb://127.0.0.1:27017/cloudpulse | database |
| JWT_SECRET | *(required)* | sign tokens – use a long random value, e.g. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| JWT_EXPIRES_IN | 1d | token lifetime |
| CLIENT_URL | http://localhost:5173 | allowed CORS origin(s), comma-separated |
| NODE_ENV | development | `production` hides error details |
| SIMULATION_INTERVAL_MS | 10000 | simulator tick |

`client/.env`: `VITE_API_URL=http://localhost:5000/api`

## 8. Running
```powershell
npm run dev            # API + web together (concurrently)
npm run dev:server     # backend only  -> http://localhost:5000
npm run dev:client     # frontend only -> http://localhost:5173
```

### Seed demo data
```powershell
npm run seed           # safe to re-run (idempotent)
npm run seed:reset     # wipes and rebuilds the demo user's data only
```
Creates 5 servers (5 regions, 3 environments), 24 h of simulated history (1 440 snapshots), 4 sample alerts (2 active, 2 resolved) and activity logs.

> **Development-only demo credentials:** `demo@cloudpulse.dev` / `Demo@12345`. Never use or create this account in production.

### Tests
```powershell
npm run test:server    # Node test runner + Supertest (uses an in-memory MongoDB)
npm run test:client    # Vitest + React Testing Library
npm test               # both
```
Set `MONGO_URI_TEST` to run the backend tests against your own MongoDB instead (a unique throw-away database is created and dropped).
Backend coverage: registration, login, duplicates, invalid credentials, unauthorized/expired tokens, server CRUD, ownership isolation, metric validation and persistence, threshold detection, duplicate-alert prevention (including a concurrency test), alert resolution, dashboard aggregation, seed idempotency, scheduler single-instance guarantee.
Frontend coverage: login form, server form validation, dashboard loading / data / error states, key components, polling hook.

## 9. Screenshots
Add images to `docs/screenshots/` and reference them here:

| Page | File |
|---|---|
| Login | `docs/screenshots/login.png` |
| Dashboard | `docs/screenshots/dashboard.png` |
| Servers | `docs/screenshots/servers.png` |
| Server details | `docs/screenshots/server-details.png` |
| Monitoring | `docs/screenshots/monitoring.png` |
| Alerts | `docs/screenshots/alerts.png` |

Capture tip: run the app with seeded data, open the page in Chrome at 1440×900, press `Win + Shift + S` (or DevTools → `Ctrl+Shift+P` → "Capture screenshot"), save as PNG.

## 10. Deployment
- **Frontend** (static): `npm run build:client` → deploy `client/dist` to Vercel / Netlify / Cloudflare Pages. Set `VITE_API_URL=https://<your-api>/api` at build time. Add an SPA fallback rewrite to `index.html`.
- **Backend**: deploy `server/` to Render / Railway / Fly.io / a VM. Start command `npm start`; set `NODE_ENV=production`, `JWT_SECRET`, `MONGO_URI`, `CLIENT_URL` (the deployed frontend origin) and `SIMULATION_INTERVAL_MS`. Run **a single instance** (the simulator runs inside the API process; scale-out would duplicate simulation, although the unique alert index still prevents duplicate alerts).
- **Database**: a local MongoDB (`127.0.0.1`) is **not reachable** from a public deployment. Use a hosted database such as MongoDB Atlas and put its connection string in `MONGO_URI`.
- This repository has **not** been deployed publicly.

## 11. Known limitations
- All data is simulated; there are no real agents or cloud integrations.
- The simulator runs inside the API process, so it assumes a single backend instance.
- Alerts are resolved manually only (no auto-resolve when a metric recovers); while an alert is active no duplicate is raised, and after resolving a new one appears if the breach persists.
- Polling is used rather than WebSockets; the default refresh is 10 s (configurable in Settings).
- No email / webhook notification channels, no roles beyond a `role` field, no password reset flow.
- Dark theme only. Charts require layout and are stubbed in unit tests, so chart rendering is verified manually.
- Local development was verified against MongoDB 8.x (via mongodb-memory-server). Run the app against your own MongoDB Community install to confirm your environment.

## 12. AI-assisted development notes
This project was built with an AI coding assistant working directly in the workspace. The honest, concrete interactions are summarised below. *(Edit the tool name to match the assistant you used – the activities describe what actually happened while building this repo.)*

| # | Suggested by the assistant | Independently verified | Achieved |
|---|---|---|---|
| 1 | Guarantee alert de-duplication at the database level with a **unique partial index** (`serverId+metricType` where `status:'active'`) in addition to a lookup in `alertService` | A concurrency test fires 6 simultaneous evaluations; the test asserts exactly one active alert. Duplicate-key (11000) is handled by returning the existing alert | No duplicate active alerts, even under races |
| 2 | Use `mongodb-memory-server` for API tests after no local `mongod` was found | Ran the full suite (28 tests) several times; checked tests can alternatively target a real DB with `MONGO_URI_TEST` | Reproducible backend tests with no external setup |
| 3 | Initial network/disk generators drifted to saturation | Smoke test against the running API showed **5/5 servers in "warning"** with ~8 active alerts; the generator was changed to mean-revert network traffic and slow disk growth, then the seed was rebuilt and re-checked (5 online, 2 sample alerts) | Realistic, non-saturating simulated metrics |
| 4 | Build failed with "stream did not contain valid UTF-8": Windows PowerShell 5.1 `Set-Content` had written files as ANSI | Located the 19 affected files by strict UTF-8 decoding, converted them, re-ran build and tests | Clean production build; lesson recorded: write files as UTF-8 |
| 5 | `usePolling` skips a tick while a request is still in flight | The first version of its test failed (2 calls instead of 3) because the guard correctly suppressed overlapping ticks; the test was rewritten to advance timers asynchronously and a dedicated "no overlap" test was added | Polling hook verified not to overlap or leak intervals |
