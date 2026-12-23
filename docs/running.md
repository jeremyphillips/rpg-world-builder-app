# Running the project

## First-time setup

```bash
nvm use            # Node >= 22
corepack enable    # pinned pnpm
pnpm install
cp apps/api/.env.example apps/api/.env   # set JWT_SECRET for prod; dev works as-is
```

Start a local MongoDB (Docker or Homebrew) — see the root
[README](../README.md#getting-started) for exact commands — then bring up the
stack.

## Dev (all apps behind one origin)

```bash
pnpm dev
```

This runs the dev proxy **and** all four app dev servers concurrently (via
Turbo: `@rpg/api`, `@rpg/public`, `@rpg/dashboard`, `@rpg/bench`). It does **not**
start UI or dashboard Storybook (`:6006` / `:6007`) — use the [Storybook](#storybook)
commands when you need them. Skipping Storybook on the default path avoids an extra
boot and keeps dashboard Vite’s `node_modules/.vite` pre-bundle cache across ordinary
app restarts (cache clears run only on explicit Storybook starts). Open the single
proxy origin:

```
http://127.0.0.1:8080
```

(`PROXY_PORT`, default `8080`, is the **browser origin**. `PORT` is only the API listen
port — see [environment.md](./environment.md#dev-app-listen-ports).)

| Route     | Lands on                                                      |
| --------- | ------------------------------------------------------------- |
| `/`       | public landing (`/login`, `/signup`)                          |
| `/app/`   | dashboard (redirects to `/login` if signed out)               |
| `/bench/` | Dev Bench (local workbench; no auth; API gated in production) |
| `/api`    | Express API                                                   |

### Why go through the proxy?

The apps call the API with **relative** paths and rely on same-origin cookies.
Visiting an app's own dev port directly (e.g. `http://127.0.0.1:3000`) makes
`/api/...` resolve against that port and **404** — and the dashboard's bare
`http://127.0.0.1:5173/app` (or bench's `http://127.0.0.1:5174/bench/`) will
show Vite's base-mismatch hint if you omit the trailing slash on the proxy path.
Always use the proxy origin (`PROXY_PORT`, default `:8080`), and note the dashboard lives at `/app/`
and Dev Bench at `/bench/` (trailing slash). Vite and the dev proxy target **`127.0.0.1`**
(IPv4); use that family in probes and docs, not a mismatched loopback host.

### Isolated worktree slot (`pnpm dev:slot`)

For a second checkout that must serve its own code, use the detached slot helper
(documented in [agent-browser.md](./agent-browser.md#isolated-worktree-slots)) instead of hand-wiring ports:

```bash
pnpm dev:slot inspect
pnpm dev:slot start --cwd /path/to/worktree
pnpm dev:slot stop --slot 1
```

Slot `0` is the human-owned primary (`127.0.0.1:8080`). Slots `>= 1` shift
`PROXY_PORT`, `PORT`, Vite ports, and Next together and set **`BENCH_URL`** (and
other `*_URL` upstreams) so `/bench` on the slot origin hits that slot's bench,
not the primary checkout's.

## Per-workspace scripts

Run a single workspace with a pnpm filter:

```bash
pnpm --filter @rpg/api dev          # API only (tsx watch on :5001)
pnpm --filter @rpg/public dev       # Next only (:3000)
pnpm --filter @rpg/dashboard dev    # Vite only (:5173 → open /app/)
pnpm --filter @rpg/bench dev        # Vite only (:5174 → open /bench/)
pnpm --filter @rpg/dashboard analyze # production build + bundle treemap (opens bundle-stats/stats.html)
```

See [apps/dashboard/docs/code-splitting.md](../apps/dashboard/docs/code-splitting.md)
for splitting conventions and interpreting the treemap.

### Storybook

Root shorthands (from the repo root):

```bash
pnpm storybook:ui         # UI primitives (:6006)
pnpm storybook:dashboard  # Dashboard composition (:6007)
pnpm storybook            # both concurrently
```

Equivalent filter commands:

```bash
pnpm --filter @rpg/ui storybook
pnpm --filter @rpg/dashboard storybook
```

| Port | Package          | Stories                                            |
| ---- | ---------------- | -------------------------------------------------- |
| 6006 | `@rpg/ui`        | Shared primitives, forms, recipes in `packages/ui` |
| 6007 | `@rpg/dashboard` | Co-located `*.stories.tsx` under `apps/dashboard`  |

Use `:6006` for design-system work; use `:6007` for content catalog and layout
composition stories that depend on dashboard paths and providers.

If Storybook reports **Failed to resolve import** for a `*.stories.tsx` path that no
longer exists, or **Failed to fetch dynamically imported module** for a story that exists
on disk, the Storybook cache is usually stale (common after deleting, moving, or refactoring
stories and their imports). Stop the dev server and restart with `pnpm storybook:dashboard`
or `pnpm storybook:ui` — both clear hoisted caches before starting. You can also run
`node tools/scripts/clear-storybook-cache.mjs` or `pnpm --filter @rpg/dashboard clean`
(or `@rpg/ui clean`) manually.

CI runs axe against both Storybooks on PRs via the
[Storybook A11y](../.github/workflows/storybook-a11y.yml) workflow (`ui` and
`dashboard` matrix jobs).

## Dev Bench CLI

Agent-facing ticket/epic commands via `@rpg/bench-cli`:

```bash
pnpm bench --help
pnpm bench seed-epics
pnpm bench list-tickets --status backlog
```

The CLI calls the API **directly** at `BENCH_API_URL` (default `http://localhost:5001`) — not through the `:8080` proxy. Start `@rpg/api` first:

```bash
pnpm --filter @rpg/api dev
```

In **production**, `/api/bench` is **not mounted** unless `DEV_BENCH_ENABLED=true` in
`apps/api/.env` (Dev Bench has no auth — keep it off on public deployments).

See [`tools/bench/README.md`](../tools/bench/README.md) for command reference and [`docs/dev-bench-agent-reference.md`](dev-bench-agent-reference.md) for field authoring detail.

## Quality gates (Turbo, all workspaces)

```bash
pnpm build       # turbo run build (excludes @rpg/bench)
pnpm build:bench # turbo run build --filter @rpg/bench
pnpm lint        # turbo run lint
pnpm typecheck   # turbo run typecheck
pnpm test        # turbo run test
pnpm format      # prettier --write .
pnpm analyze     # fallow code-health report
```

## Troubleshooting

| Symptom                                          | Cause / fix                                                          |
| ------------------------------------------------ | -------------------------------------------------------------------- |
| "Could not establish a session token." on a form | Loaded an app on its own port — use `http://127.0.0.1:8080` (proxy). |
| Vite "public base URL of /app/" hint             | Visit `/app/` (trailing slash); the proxy 302s bare `/app`.          |
| Vite "public base URL of /bench/" hint           | Visit `/bench/` (trailing slash); the proxy 302s bare `/bench`.      |
| Dev Bench API 404 when testing UI                | Use `http://127.0.0.1:8080/bench/`, not bare `:5174`.                |
| Proxy `/bench` shows another checkout's UI       | Set `BENCH_URL` (slot helper does this); see environment.md.         |
| Dev Bench API 404 in production                  | Expected unless `DEV_BENCH_ENABLED=true` on the API.                 |
| API exits on boot with an env error              | Fill in `apps/api/.env` (or set `JWT_SECRET` in production).         |
| API can't connect to Mongo                       | Start MongoDB; check `MONGODB_URI`. See root README.                 |
