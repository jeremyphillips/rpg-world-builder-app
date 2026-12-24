# Architecture

Cross-cutting overview of how the RPG World Builder monorepo fits together. For
app- and package-specific detail, follow the links into each workspace's own
README and `docs/`.

## Workspaces

```text
apps/
  public/      # Next.js (App Router): landing + login/signup   -> served at /
  dashboard/   # Vite + React SPA: authenticated DM workspace    -> served at /app
               # Storybook (:6007) for composition stories (see verification-artifacts.md)
  bench/       # Vite + React SPA: Dev Bench workbench            -> served at /bench
  api/         # Express 5 + Mongoose: auth + domain API          -> served at /api
packages/
  config/      # shared tsconfig / eslint / prettier / vitest / storybook presets
  contracts/   # Zod schemas + inferred TS types (single source of truth)
  dev-bench-core/  # Dev Bench domain helpers (workflow, seeds, agent formatting)
  api-client/  # same-origin fetch + CSRF + auth helpers (fetchSession, logout)
  catalog/     # system SRD seed JSON + validated loaders (shared catalog data)
  name-generator-core/  # pure name generation and convention recommendation
  name-generator-data/  # naming conventions manifest + lazy collection loaders
  character-narrative-core/  # pure character narrative composition
  character-narrative-data/  # narrative fragment collections + lazy loaders
  character-narrative-integrations/  # dashboard-facing narrative generation wiring
  ui/          # shadcn primitives, Tailwind v4 preset, design tokens
               # Storybook (:6006) for primitives, forms, recipes
               # Styling policy → AGENTS.md § Styling conventions; depth → packages/ui/docs/
tools/
  proxy/       # single-origin dev reverse proxy
  bench/       # @rpg/bench-cli — agent CLI (pnpm bench)
docs/          # this folder — cross-cutting architecture/env/run guides
```

| Workspace                               | README                                                                                                        |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `@rpg/public`                           | [apps/public/README.md](../apps/public/README.md)                                                             |
| `@rpg/dashboard`                        | [apps/dashboard/README.md](../apps/dashboard/README.md)                                                       |
| `@rpg/bench`                            | [apps/bench/README.md](../apps/bench/README.md)                                                               |
| `@rpg/api`                              | [apps/api/README.md](../apps/api/README.md)                                                                   |
| `@rpg/config`                           | [packages/config/README.md](../packages/config/README.md)                                                     |
| `@rpg/contracts`                        | [packages/contracts/README.md](../packages/contracts/README.md)                                               |
| `@rpg/dev-bench-core`                   | [packages/dev-bench-core/src/index.ts](../packages/dev-bench-core/src/index.ts)                               |
| `@rpg/bench-cli`                        | [tools/bench/README.md](../tools/bench/README.md)                                                             |
| `@rpg/api-client`                       | [packages/api-client/README.md](../packages/api-client/README.md)                                             |
| `@rpg/catalog`                          | [packages/catalog/README.md](../packages/catalog/README.md)                                                   |
| `@rpg/name-generator-core`              | [packages/name-generator-core/README.md](../packages/name-generator-core/README.md)                           |
| `@rpg/name-generator-data`              | [packages/name-generator-data/README.md](../packages/name-generator-data/README.md)                           |
| `@rpg/character-narrative-core`         | [packages/character-narrative-core/README.md](../packages/character-narrative-core/README.md)                 |
| `@rpg/character-narrative-data`         | [packages/character-narrative-data/README.md](../packages/character-narrative-data/README.md)                 |
| `@rpg/character-narrative-integrations` | [packages/character-narrative-integrations/README.md](../packages/character-narrative-integrations/README.md) |
| `@rpg/ui`                               | [packages/ui/README.md](../packages/ui/README.md)                                                             |

## Single-origin topology

All four apps sit behind **one origin**, routed by path. The browser only ever
talks to that single origin, which removes CORS, allows a host-only session
cookie, and keeps cross-app redirects as relative paths.

```mermaid
flowchart LR
  proxy["Reverse proxy (single origin)"]
  publicApp["Next.js public app\nlanding + login/signup\n(/)"]
  dashboard["Vite dashboard SPA\nDM workspace\n(/app)"]
  bench["Vite Dev Bench SPA\n(/bench)"]
  api["Express 5 API\n(/api)"]
  mongo[("MongoDB / Mongoose")]
  ui["packages/ui"]
  contracts["packages/contracts"]
  apiClient["packages/api-client"]

  proxy -->|"/"| publicApp
  proxy -->|"/app"| dashboard
  proxy -->|"/bench"| bench
  proxy -->|"/api"| api
  api --> mongo
  publicApp --- ui
  dashboard --- ui
  bench --- ui
  publicApp --- contracts
  publicApp --- apiClient
  dashboard --- contracts
  dashboard --- apiClient
  bench --- contracts
  bench --- apiClient
  api --- contracts
```

| Path     | App                             | Dev upstream            |
| -------- | ------------------------------- | ----------------------- |
| `/`      | Next public app                 | `http://127.0.0.1:3000` |
| `/app`   | Vite dashboard (code-split SPA) | `http://127.0.0.1:5173` |
| `/bench` | Vite Dev Bench SPA              | `http://127.0.0.1:5174` |
| `/api`   | Express API                     | `http://127.0.0.1:5001` |

In dev this routing is provided by
[`tools/proxy/dev-proxy.mjs`](../tools/proxy/dev-proxy.mjs) (listens on `:8080`);
in prod the platform's reverse proxy / CDN performs the same path routing. The
dashboard is built with Vite `base: "/app/"`, so it is served (and its router
runs) under `/app`. Dev Bench uses `base: "/bench/"` under `/bench`. Route
screens are lazy-loaded to keep the entry chunk small;
see [apps/dashboard/docs/code-splitting.md](../apps/dashboard/docs/code-splitting.md).

## Auth flow

Login/signup live **only** on the public app. The API issues a host-only
`httpOnly` session cookie plus a readable CSRF token (double-submit). The
dashboard gates itself by calling `GET /api/auth/me` and redirects
unauthenticated visitors back to the public `/login`.

```mermaid
sequenceDiagram
  participant U as User
  participant P as Public (/)
  participant A as API (/api)
  participant D as Dashboard (/app)
  U->>P: submit login form
  P->>A: POST /api/auth/login (same-origin, + CSRF header)
  A->>A: verify bcrypt, sign JWT
  A-->>P: Set-Cookie httpOnly session (host-only) + CSRF token
  P-->>U: redirect to /app/
  U->>D: open /app/
  D->>A: GET /api/auth/me (cookie auto-sent)
  A-->>D: { user, activeCampaign } or 401
  D-->>U: render workspace, or redirect to /login
```

The public app uses the same `GET /api/auth/me` contract for its header and to
redirect signed-in users away from `/login` and `/signup`. Cross-app navigation
paths (`/app/`, `/login`, `/app/account`, …) are centralized as
`CROSS_APP_PATHS` in `@rpg/contracts`.

Details: [public auth forms](../apps/public/docs/auth-forms.md),
[dashboard auth guard](../apps/dashboard/docs/auth-guard.md),
and the API's cookie/CSRF model in [apps/api/README.md](../apps/api/README.md).

## Realtime (Socket.IO)

The API attaches Socket.IO to the same HTTP server as Express (`path:
/api/socket.io`). The dev proxy forwards WebSocket upgrades for `/api*`.

- **Auth:** handshake reads the `rpg_session` cookie, verifies the JWT, confirms
  the user exists, and joins `user:{userId}` only.
- **Delivery boundary:** post-persistence helpers in `apps/api/src/realtime/`
  (`deliverToUser`, `deliverNotificationUpserted`, `deliverNotificationRead`,
  `deliverConversationActivity`). Domain services never call `io.to(...).emit`
  directly.
- **Events:** transport-focused DTO envelopes with monotonic `version` fields —
  see [apps/api/docs/notifications.md](../apps/api/docs/notifications.md).
- **Single instance:** the default in-memory adapter fans out within one API
  process. Set `REDIS_URL` on the API to enable the Redis adapter before running
  multiple replicas; sticky sessions alone are insufficient for room fanout.
- **Dashboard client:** `RealtimeProvider` under `AuthGuard` patches feature-local
  TanStack Query caches (bell first page, conversation list/thread, inbox invalidation).
  Slow polling stays enabled while connected; reconnect refetch is scoped to active
  surfaces only.

Event catalog and version rules →
[apps/api/docs/notifications.md](../apps/api/docs/notifications.md).
Package layout → [apps/api/src/realtime/README.md](../apps/api/src/realtime/README.md).

## Shared contracts & UI

- **`@rpg/contracts`** is the single source of truth for domain/DTO shapes:
  Zod schemas with `z.infer` types, organized under `shared/` (auth, users,
  media), `rpg/content/` (catalog types), `rpg/runtime/` (character sheets),
  and `rpg/campaign/` (campaign + ruleset patches). The API validates against
  them; apps reuse the same schemas with `@hookform/resolvers/zod`.
  Package layout → [packages/contracts/docs/structure.md](../packages/contracts/docs/structure.md).
  Cross-cutting SSOT / drift-prevention policy → [architecture-ssot.md](./architecture-ssot.md).
  Reusable content media (phased rollout) → [content-media.md](./content-media.md).
  Campaign **rules vocabulary** (creature types, …) is documented in
  [vocabulary.md](./vocabulary.md).
  Cross-content relationship ownership, projections, and mutation rules →
  [cross-content-relationships.md](./cross-content-relationships.md).
  Campaign character relationships (people, organizations, places, property) are
  persisted in the `character_relationships` collection and exposed through
  `apps/api/src/features/character-relationships/`. Dashboard authoring uses
  `character/lib/relationship/` and builder draft `relationshipEdges`; narrative
  generation consumes a bounded `NarrativeRelationshipFacts` projection from
  `@rpg/character-narrative-integrations` — never raw graph documents.
- **`@rpg/name-generator-core`** and **`@rpg/name-generator-data`** provide the
  experimental name generator foundation (pure generation + lazy fixture data).
  Contracts live on the isolated `@rpg/contracts/name-generator` subpath — not
  the root contracts barrel.
- **`@rpg/character-narrative-core`**, **`@rpg/character-narrative-data`**, and
  **`@rpg/character-narrative-integrations`** provide the character narrative
  generator (pure composition + lazy authored fragments + dashboard wiring).
  Contracts live on the isolated `@rpg/contracts/character-narrative` subpath —
  not the root contracts barrel.
- **`@rpg/api-client`** provides same-origin `fetch` wrappers (CSRF header,
  `ApiError`, `fetchSession`, `logout`) shared by the public and dashboard apps.
  No React dependency — apps wire it through TanStack Query hooks locally.
- **`@rpg/ui`** ships shadcn primitives, the Tailwind v4 preset, and design
  tokens (`@rpg/ui/styles.css`) consumed by both apps. Storybook is split:
  `@rpg/ui` on `:6006` for the design system; `@rpg/dashboard` on `:6007` for
  app composition stories. Shared Storybook factories live in
  [`@rpg/config/storybook`](../packages/config/README.md#storybook).

## Feature-first organization

Each app organizes code under `src/features/<feature>/` with a public `index.ts`
barrel. An ESLint boundary rule (`@rpg/config/eslint/base`) forbids importing
another feature's internals — cross-feature imports must go through its
`index.ts`. Cross-cutting directory principles →
[directory-organization.md](./directory-organization.md). The dashboard's domain
feature slots are documented in
[apps/dashboard/docs/feature-conventions.md](../apps/dashboard/docs/feature-conventions.md)
and [feature-structure.md](../apps/dashboard/docs/feature-structure.md). Card,
row, and entity surface selection starts at
[apps/dashboard/docs/card-guide.md](../apps/dashboard/docs/card-guide.md).

## Build & tooling

Turborepo orchestrates `build`, `lint`, `typecheck`, and `test` across
workspaces (`turbo.json`); pnpm workspaces manage dependencies. Shared TS, ESLint,
Prettier, and Vitest presets live in `@rpg/config`. See
[running.md](./running.md) and [environment.md](./environment.md).

For lifecycle fields and multi-step workflows audited as implicit state machines,
see [implicit-state-machines.md](./implicit-state-machines.md).
