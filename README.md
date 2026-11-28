# Manila — Chrome extension

A side-panel extension for [Manila](https://hq.yourmanila.app):
start/stop your timer and log an expense without switching to the app. Scaffolded
the same way as GrovLink Web Clipper (WXT + React, MV3, Cognito email/password
login via aws-amplify).

## What it does

- **Toolbar icon → side panel.** Clicking the icon opens the panel.
- **Sign-in.** Email and password or Google, on the extension's own sign-in
  screen, against the same Cognito pool and app client as the admin app (no
  Hosted UI). "Use local dev login instead" is offered on local builds only.
- **Organization (tenant).** After sign-in the panel loads `/users/me` and
  `/tenants/mine` and picks the tenant the same way the admin app does
  (`admin/src/app/core/tenant.service.ts`): a super user's last choice (else the
  first tenant), everyone else's own tenant or last choice. It is sent as
  `x-tenant-slug` on every call. People who can work in more than one tenant see
  an **Organization** picker under the header; switching reloads the panel.
- **Role-aware.** The header shows Admin, the tenant role (Member, Guest) or
  Client. The Timer and Expense tabs appear only when the person's role allows
  creating time or expenses in that tenant (same rule as `allows()` in
  `libs/shared/src/lib/permissions.ts`).
- **Timer tab.** Same timer as the admin dashboard and timesheet: one running
  timer, kept on the server. Start with an optional project (or a client when
  there is no project), a task, Task Manager work tasks, an Asana task (when
  Asana is connected and the project is linked), and notes. Stop it here or in
  the app. Below it, today's entries with a **Start** button (the timesheet's
  restart). Timers left in the browser by older versions of the extension show
  under "Not saved yet" until saved or discarded.
- **Expense tab.** Same fields as the admin "New expense" dialog: description,
  date, amount, the tenant's own categories and payment methods (Settings →
  Expenses and Invoicing), client then project, project defaults for
  Reimbursable/Billable, mileage (miles × the organization's rate), notes and a
  receipt (image or PDF). No approval step: a logged expense is final at once.

## What's deliberately left out (for now)

- **No editing or deleting** of time entries or expenses; that stays in the app.
- **No Asana sync from the panel.** The Asana task picker lists tasks already
  synced to the project; the admin dialog's sync-on-open isn't repeated here.
- **No context menu / page capture.** Everything is typed in manually.
- **No notifications.**

## Prerequisites

1. `Manila.Platform` running locally:
   ```sh
   cd /path/to/Manila.Platform
   npm run dev
   ```
   This gives you an API at `http://localhost:3101/api` and admin at
   `http://localhost:4301`.

   The API allows `chrome-extension://` origins through CORS (`api/src/main.ts`);
   `host_permissions` alone does not exempt extension pages from CORS.

2. Node 20+ (built with Node 22, matching the main repo).

## Setup

```sh
npm install
npm run build
```

This produces `.output/chrome-mv3/` pointed at **production**
(`api.yourmanila.app`). In Chrome:

1. Go to `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select `.output/chrome-mv3`

For live-reload while making changes against your **local** API, use
`npm run dev` instead (requires the local Back Office stack running). Keep
Chrome's unpacked extension pointed at `.output/chrome-mv3` while the dev
server runs; WXT rebuilds on save (close and reopen the side panel to pick up
UI changes). `package.json` pins WXT's Vite to 5.4.x because Vite 6.4+ breaks
`wxt` dev pre-render with a `Missing field moduleType` error.

To build explicitly for localhost instead of prod:

```sh
npm run build:local
```

## Local API development

If you're actively changing the Manila API locally:

1. `Manila.Platform` running locally (`npm run dev` in that repo).
2. `npm run build:local` or `npm run dev` in this repo.
3. Sign in with email/password (same Cognito pool) or **Use local dev login**
   with `admin@upstart.test`.

## Build output

`npm run build` (default) talks to production. `npm run build:local` talks to
`http://localhost:3101/api`. The extension name in Chrome shows **(dev)** for
local builds so you can tell which is loaded.

## Trying it out

**Local API** (`npm run build:local` or `npm run dev`):

1. Click the toolbar icon — the side panel opens on the sign-in screen.
2. Either sign in with email/password (same Cognito pool as local admin), or click
   **Use local dev login instead**, leave the default email
   (`admin@upstart.test`), and continue.

**Production API** (`npm run build` — the default):

1. Reload the extension in `chrome://extensions` after building.
2. Sign in with the same email and password you use at
   `https://hq.yourmanila.app`.

Then:

3. If you can work in more than one organization, pick it under the header.
4. **Timer tab:** optionally pick a project (or a client), task and work tasks,
   add notes, click **Start timer**. The running timer also shows on the app's
   dashboard and timesheet; click **Stop** here or there.
5. **Expense tab:** fill in a description and amount (or pick the Mileage
   category and enter miles), optionally the rest, then **Log expense**.

## Project layout

```
entrypoints/
  background.ts       service worker: opens the side panel on icon click
  sidepanel/
    App.tsx            login (Cognito + Google + dev), tenant picker, tabs
    TimerTab.tsx       server-side timer + today's entries
    ExpenseTab.tsx     new expense (categories, payment methods, mileage)
    style.css
lib/
  api.ts               fetch wrapper for the API (sends x-tenant-slug): me,
                       tenants, projects, clients, work tasks, time entries,
                       expenses, categories, payment methods, mileage rate
  access.ts            role/permission check, mirrors allows() in the main repo
  tenant.ts            remembered tenant choice + the admin app's pick rule
  localTimers.ts       reads timers saved in the browser by older versions
  cognitoAuth.ts        Cognito email/password + Google login (same pool as admin app)
  devAuth.ts            chrome.storage-backed dev credentials (just an email)
  config.ts             API_BASE / ADMIN_BASE_URL, keyed by WXT_API_ENV
dev-keys/
  manila-extension-dev-key.pem — local pinned ID (gitignored); see dev-keys/README.md
```

## Chrome Web Store

### Build the upload package

```sh
npm run compile    # optional
npm run zip:store
```

Upload the zip under `.output/` (not `zip:release` — that build still includes
`manifest.key` for a stable local extension ID).

Bump `version` in `wxt.config.ts` before each store submission.

### Your checklist (dashboard)

1. Open the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
   (one-time $5 developer registration if needed).
2. **New item** → upload the zip from `npm run zip:store`.
3. **Listing:** name **Manila**, use the manifest description, screenshots of the
   side panel (sign-in, timer, expense), and icon assets from `public/icon/`.
4. **Privacy policy:** public URL required (identity + API access). Host your
   policy on your site and paste the link in the dashboard.
5. **Privacy practices / permissions:** declare auth tokens in extension storage,
   API calls to `api.yourmanila.app`, and Cognito (`auth.yourmanila.app`,
   `cognito-idp.us-west-2.amazonaws.com`). Justify `storage`, `sidePanel`, and
   `identity` (timer/expense side panel + Google sign-in).
6. Submit for review.

### After the first publish

The Web Store extension ID will **not** match local dev
(`aokohgcmhdgdahihoeglgohkdhnkbgoc`). In AWS Cognito (Manila app client), add
allowed callback and sign-out URL:

`https://<store-extension-id>.chromiumapp.org/`

Find the ID on the dashboard item page. Google sign-in will not work until this
is set. Email/password via Amplify does not use that redirect. API CORS already
allows any `chrome-extension://` origin.

Later updates: run `npm run zip:store` again and upload a new version in the
same dashboard item.
