# Browser verification for agents

How Cursor (or other) agents should sign in and check dashboard work locally.
This is **dev-only** tooling — not loaded by any app at runtime.

## Dev origin

Run `pnpm dev` and use the **proxy** URL (default `http://127.0.0.1:8080`), not
the Vite or Next dev ports directly. Cookies and CSRF must stay same-origin.

| Env var                        | Meaning                                                                                                |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `PROXY_PORT`                   | Single browser origin (`:8080` default) — open this in Playwright and manual checks                    |
| `PORT`                         | Express API listen port only (`:5001` default) — **not** the URL agents should browse                  |
| `BENCH_URL`                    | Upstream for `/bench` on the proxy (default `http://127.0.0.1:5174`; must match the slot's bench Vite) |
| `FORM_VALIDATION_PROXY_ORIGIN` | Override proxy origin for dashboard form-validation browser tests                                      |
| `DEV_AGENT_ENV_FILE`           | Credentials file when the worktree is not the repo that owns root `.env.local`                         |

Full port tables: [environment.md](./environment.md#dev-app-listen-ports).

### Isolated worktree slots

When a worktree must serve different code than the human-owned primary on
`127.0.0.1:8080`, start a **detached** slot — do not rely on Cursor background
shells for a durable stack (window reloads can kill them).

```bash
pnpm dev:slot inspect
pnpm dev:slot start --cwd /path/to/worktree   # picks a free slot index >= 1
pnpm dev:slot stop --slot 1                     # stops only that helper-owned slot
```

The helper aligns `PROXY_PORT`, `PORT`, Vite/Next ports, and sets `BENCH_URL` plus
other upstream `*_URL` values so `/bench` on the slot origin does not proxy to the
primary checkout. Reuse a healthy matching stack when the code under test is already
served there; start a slot only when the checkout must differ.

Pin browser tests with `FORM_VALIDATION_PROXY_ORIGIN=http://127.0.0.1:8082` (example)
and point `DEV_AGENT_ENV_FILE` at the checkout that holds `DEV_AGENT_*` if needed.

### Agent investigation rules (timeouts / wrong origin)

When diagnosing slow or flaky local browser work:

1. **Bound evidence reads** — sample recent terminal output; do not glob whole agent-transcript trees or read multi‑megabyte logs end-to-end.
2. **Never treat an interrupted command as pass or fail** — window reloads and killed shells are inconclusive; re-check listeners and `GET /api/health` + `GET /app/` on the intended origin.
3. **Do not start a long-lived `pnpm dev` as a Cursor-owned background shell** — use the human primary stack, or `pnpm dev:slot` for detached isolation.
4. **Readiness** — `/login` or CSRF alone can succeed while the dashboard Vite is still down; require `/api/health` and `/app/` on the **proxy** origin before long UI walks.

| Route     | App                                               |
| --------- | ------------------------------------------------- |
| `/login`  | Public app — login/signup forms                   |
| `/app/`   | Dashboard — requires session; else redirect login |
| `/bench/` | Dev Bench — no auth                               |
| `/api/*`  | Express API                                       |

Proxy env vars: [environment.md](./environment.md#dev-proxy-variables).

## Credentials file (repo root)

Keep **`.env.local` at the repository root**, not under `apps/dashboard/`.

- Login happens on the **public** app; the session is shared across `/app/` on
  the same origin.
- The API does not auto-load dotenv files ([environment.md](./environment.md)).
- Vite in the dashboard only exposes `VITE_*` to client bundles — do **not**
  put agent passwords in dashboard env or `VITE_` variables ([AGENTS.md](../AGENTS.md)
  **Secrets / RSC boundary**).

Copy this shape into gitignored `.env.local` (never commit):

```bash
DEV_AGENT_EMAIL=your-agent@example.com
DEV_AGENT_PASSWORD=your-long-password
```

Use plain values — no trailing `\n` unless that character is literally part of
the password.

Create the user once via `http://127.0.0.1:8080/signup` (or register through
the API in dev). Reuse the same account across agent runs. API integration tests
use ephemeral users via `apps/api/src/test/auth-agent.ts`; that is separate
from your long-lived local Mongo user.

## Monster route validation (proxy browser)

With `pnpm dev` on `:8080` and root `.env.local` (`DEV_AGENT_*`), run:

```bash
pnpm --filter @rpg/dashboard exec vitest run \
  --config vitest.node.config.ts \
  src/features/content/monsters/lib/statistics/__tests__/monster-form-validation-proxy.browser.test.ts \
  --testTimeout=180000 --hookTimeout=120000
```

The test seeds session cookies through `/api/auth/csrf` + `/api/auth/login`, then drives Swarm edit on the proxy origin. The shared harness probes **`/api/health`** and **`/app/`** (short timeout) before opening Playwright; without a ready stack or `DEV_AGENT_*`, the `describe` is omitted or fails fast instead of timing out on CSRF-only checks.

For an isolated worktree proxy, set `FORM_VALIDATION_PROXY_ORIGIN` to that
slot's origin (for example `http://127.0.0.1:8082`). Set `DEV_AGENT_ENV_FILE` to the checkout that holds `DEV_AGENT_*` when the worktree does not share root `.env.local`.

## Spell resolution save (proxy browser)

With `pnpm dev` on `:8080` and root `.env.local` (`DEV_AGENT_*`), run:

```bash
pnpm --filter @rpg/dashboard exec vitest run \
  src/features/content/spells/lib/statistics/spell-form-validation-proxy.browser.test.ts \
  --testTimeout=180000 --hookTimeout=120000
```

The test opens Sacred Flame (`srd-cc-5.2.1:sacred-flame`) on the campaign spell edit route, asserts structured saving-throw authoring chrome on the Resolution tab, and polls live preview / player-facing copy for save and DC signals.

## Login flow (browser)

1. Open `http://127.0.0.1:8080/login`.
2. Submit `DEV_AGENT_EMAIL` and `DEV_AGENT_PASSWORD` from `.env.local`.
3. Expect redirect to `/app/` when the session is valid.

Session model: [AGENTS.md](../AGENTS.md) **Auth model**; dashboard guard detail →
[apps/dashboard/docs/auth-guard.md](../apps/dashboard/docs/auth-guard.md).

## Quick API check (optional)

From the repo root, agents can verify credentials without the browser:

```bash
# Read DEV_AGENT_* from .env.local, then POST /api/auth/login on the proxy
```

A `401` usually means the user is missing in this Mongo DB or the password in
`.env.local` does not match the stored bcrypt hash.

## Admin / superadmin surfaces

New signups default to platform role `user`. Testing `/app/…` admin routes
requires promoting the account in local Mongo (same as manual admin dev work).
See [apps/api/docs/admin-users.md](../apps/api/docs/admin-users.md).

## When auth is not needed

Use `/bench/` for Dev Bench UI work. Storybook (`@rpg/ui` / dashboard stories)
does not use this login path.
