# Environment & configuration

## Prerequisites

- **Node** `>= 22` — see [`.nvmrc`](../.nvmrc); run `nvm use`.
- **pnpm** — the repo pins `pnpm@11.5.2` via `packageManager`; enable with
  `corepack enable`.
- **MongoDB** `>= 7` running locally, or Docker to run one. Setup commands are
  in the root [README](../README.md#getting-started).

## API environment variables

The API validates its environment at startup (`apps/api/src/env.ts`); a
misconfiguration fails fast with a clear message. Copy the example for local
reference, then **export** the values you need — the dev server does not load
`apps/api/.env` automatically (see [README](../README.md#getting-started)):

```bash
cp apps/api/.env.example apps/api/.env
export MONGODB_URI='mongodb://127.0.0.1:27017/rpg?replicaSet=rs0'  # replica-set Mongo only
```

| Variable                 | Required      | Default                                        | Purpose                                                                     |
| ------------------------ | ------------- | ---------------------------------------------- | --------------------------------------------------------------------------- |
| `NODE_ENV`               | no            | `development`                                  | `development` \| `test` \| `production`                                     |
| `PORT`                   | no            | `5001`                                         | API listen port (the proxy forwards `/api` here)                            |
| `MONGODB_URI`            | no            | `mongodb://127.0.0.1:27017/rpg`                | MongoDB connection string                                                   |
| `MONGO_TRANSACTION_MODE` | no            | `auto`                                         | `auto` / `required` / `disabled` — see below                                |
| `JWT_SECRET`             | **prod only** | dev fallback outside production                | Session JWT signing secret (min 16 chars)                                   |
| `JWT_EXPIRES_IN`         | no            | `7d`                                           | Session lifetime (ms/vercel-style duration)                                 |
| `EMAIL_PROVIDER`         | no            | `fake` (test), `ethereal` (dev), `smtp` (prod) | Invite email transport; `ethereal` logs a browser preview URL to API stdout |
| `APP_BASE_URL`           | no            | `http://localhost:8080`                        | Public origin used in invite links                                          |
| `SMTP_HOST`              | smtp only     | —                                              | SMTP server hostname                                                        |
| `SMTP_PORT`              | smtp only     | —                                              | SMTP server port                                                            |
| `SMTP_USER`              | smtp only     | —                                              | SMTP auth username                                                          |
| `SMTP_PASS`              | smtp only     | —                                              | SMTP auth password                                                          |
| `SMTP_FROM_ADDRESS`      | smtp only     | `no-reply@localhost` (non-prod)                | From address for outbound invite email                                      |

> Outside production a dev fallback `JWT_SECRET` is used if unset, so the API
> boots with zero config against a local Mongo. In production `JWT_SECRET` is
> required and must be at least 16 characters.

### MongoDB transactions (`MONGO_TRANSACTION_MODE`)

Invite completion and related orchestrations can run inside multi-document
transactions when the deployment supports them. Capability is resolved **once at
startup** after `connectDb` — not per request.

| Value      | Behavior                                                                |
| ---------- | ----------------------------------------------------------------------- |
| `auto`     | Use transactions when supported; otherwise compensating deletes/`$pull` |
| `required` | Fail API startup if transactions are unavailable                        |
| `disabled` | Always use compensation (standalone Mongo, tests that assert rollback)  |

**Standalone Mongo** (default Docker / Homebrew setup) does not support
transactions — `auto` falls back to compensation. **Composite Building create** (plans with
Organization drafts or relationships) requires transactions and returns
`transactions_unavailable` on standalone Mongo. Building-only create works without transactions. For local transaction
development and integration tests, use the replica-set compose file:

```bash
docker compose -f docker-compose.mongo-rs.yml up -d
# wait for mongo-rs-init, export MONGODB_URI, then restart the API (see README)
export MONGODB_URI='mongodb://127.0.0.1:27017/rpg?replicaSet=rs0'
```

## Dev app listen ports

Override these when running isolated slots via [`pnpm dev:slot`](../package.json)
(`node tools/dev/dev-slot.mjs`) so each process binds a free port without editing
package scripts. Defaults match a normal `pnpm dev` checkout.

**Naming:** `PROXY_PORT` is what you open in the browser (the single dev origin).
`PORT` is the **Express API** listen port only. Isolated worktrees often need
`PORT=8082`-style mistakes avoided — shift `PROXY_PORT` (and the slot helper's
aligned port set), not `PORT` alone.

| Variable                   | Default | App / surface                             |
| -------------------------- | ------- | ----------------------------------------- |
| `PROXY_PORT`               | `8080`  | Single-origin dev proxy                   |
| `PUBLIC_PORT`              | `3000`  | `@rpg/public` (`next dev` / `start`)      |
| `DASHBOARD_PORT`           | `5173`  | `@rpg/dashboard` Vite                     |
| `BENCH_PORT`               | `5174`  | `@rpg/bench` Vite                         |
| `PORT`                     | `5001`  | `@rpg/api` Express (see table above)      |
| `STORYBOOK_UI_PORT`        | `6006`  | `@rpg/ui` Storybook (`pnpm storybook:ui`) |
| `STORYBOOK_DASHBOARD_PORT` | `6007`  | `@rpg/dashboard` Storybook                |

Vite dev servers and Storybook set `strictPort: true` and bind **`127.0.0.1`**
(IPv4 loopback). The API exits on `EADDRINUSE` instead of leaving `tsx watch`
running. Use `127.0.0.1` in probe URLs and dev-proxy upstream defaults — not
`[::1]` — so harnesses and the proxy agree with the bound family.

## Dev proxy variables

The single-origin dev proxy ([`tools/proxy/dev-proxy.mjs`](../tools/proxy/dev-proxy.mjs))
is configurable via env (all optional). When a `*_URL` var is unset, upstream
targets are built from the listen-port vars above using `http://127.0.0.1:<port>`.

| Variable                | Default (from ports)             | Purpose                                                                     |
| ----------------------- | -------------------------------- | --------------------------------------------------------------------------- |
| `PROXY_PORT`            | `8080`                           | Single dev origin                                                           |
| `PUBLIC_URL`            | `http://127.0.0.1:3000`          | Next public app                                                             |
| `DASHBOARD_URL`         | `http://127.0.0.1:5173`          | Vite dashboard                                                              |
| `BENCH_URL`             | `http://127.0.0.1:5174`          | Vite Dev Bench                                                              |
| `API_URL`               | `http://127.0.0.1:5001`          | Express API                                                                 |
| `DEV_PROXY_REQUEST_LOG` | off (`1`/`true`/`yes` to enable) | Log each proxied HTTP request: method, path, upstream URL, status, duration |

When `BENCH_URL` is unset, the proxy derives bench upstream from `BENCH_PORT`.
For worktree slots, pin **`BENCH_URL`** to that slot's bench Vite (the detached
slot helper sets `BENCH_URL` and sibling `*_URL` vars automatically).

### Agent browser tests

| Variable                       | Purpose                                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `FORM_VALIDATION_PROXY_ORIGIN` | Proxy origin for dashboard form-validation browser tests (default `http://127.0.0.1:8080`)                                          |
| `DEV_AGENT_ENV_FILE`           | Path to `.env.local` with `DEV_AGENT_*` when the worktree uses a different credentials file than the default repo-root `.env.local` |

Readiness probes for those tests require **`GET /api/health`** and **`GET /app/`**
on the proxy origin (short timeout). A lone CSRF or `/login` 200 is not enough.

## Frontend configuration

The apps make **relative, same-origin** API calls (`fetch("/api/...")`) — there
is no API base URL env var, by design (see [architecture.md](./architecture.md)).
The dashboard's served base path is fixed at `/app/` in `vite.config.ts`.
