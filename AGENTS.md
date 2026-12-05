# AGENTS.md

Guidance for AI agents working in this repo. Concise by design — follow the
links for depth. See [docs/architecture.md](docs/architecture.md) for the
system overview.

## Project stage

This is a **dev-only** project — no production users or live data. When
changing schemas (MongoDB, Zod contracts in `@rpg/contracts`, catalog JSON,
etc.), prefer the direct, clean shape over backward-compatible migrations. Do
not add migration scripts, versioned transforms, or dual-read paths unless the
user explicitly asks.

Workspaces are private (no external/npm consumers). Prefer clean barrels and
subpath exports over shims; export renames are not semver — fix importers;
typecheck and tests catch misses.

## Quality gate

Hook scripts define **repository checkpoints** ([`.husky/pre-commit`](.husky/pre-commit),
[`.husky/pre-push`](.husky/pre-push)); package scripts in root `package.json`
(`gate:*`, `*:affected`) must stay in sync with those hooks. Agents invoke hooks
only when the user asks for the matching checkpoint (see below)—not after every task.

### Agent validation (default)

For normal Cursor work, finish after **focused validation** of changed behavior when
no more specific requirements apply (ad hoc tasks).

When the user or an approved refinement establishes mandatory scope and
verification—in a plan file, conversation, remediation prompt, review follow-up, or
checklist—that **overrides** this default finish line for scope and verification only,
not for repository gates. **Priority / risk order** sets sequence; it does not permit
omitting other approved unblocked work. Detail →
[docs/agent-validation.md](docs/agent-validation.md#plan-execution).

**Do not** run the pre-commit hook, `pnpm gate:pre-push`, root `pnpm build`, or
`pnpm coverage` during ordinary agent tasks unless the user explicitly requests a
**commit/checkpoint**, **push/PR/full validation**, or equivalent.

Default loop:

```text
narrowest relevant Vitest paths → targeted typecheck/lint when useful → broader affected checks only if warranted
```

- **Tests:** `pnpm --filter <pkg> exec vitest run --bail=0 <paths>` (one process, no Turbo).
  For `@rpg/api`, pass `--project api:unit` or `--project api:integration` so pure lib
  tests do not boot Mongo.
- **Types / lint:** package or `pnpm typecheck:affected` / `pnpm lint:affected` when the
  edit needs them—not by default every time.
- **Affected graph:** use `pnpm test:affected`, `pnpm test:affected:local`, or
  `pnpm lint:affected` / `pnpm typecheck:affected` when shared packages, wide blast
  radius, or unclear regressions justify the cost—not as a routine end-of-task step.
  Broad affected typecheck, lint, and tests run at **push** via `pnpm gate:pre-push`, not on every
  commit.
- **`pnpm test:affected:gate`:** collect-all package tests on the `…[origin/main]` graph
  (`--continue=always`, failure summary, nonzero when any package fails). Invoked from
  `gate:pre-push`; do not run manually before push unless debugging—the pre-push hook runs it.
- **`pnpm test:affected:collect`:** optional **diagnostic** on the same `...[HEAD]` graph
  (continue after failures, inventory at `.tmp/test-affected-collect.log`). Not required
  before `test:affected:gate` or to finish a task; not a hook or CI gate.

When finishing, **report** which checks ran and which repository gates (pre-commit,
pre-push) were **intentionally deferred**, and whether the handoff is **plan complete**
or an **incomplete handoff** (see **Approved work**). Sync plan frontmatter `todos`
when a `.cursor/plans/*.plan.md` applied.

### Repository gates (checkpoints)

| User intent                 | What to run                                                                                   |
| --------------------------- | --------------------------------------------------------------------------------------------- |
| Commit / checkpoint         | Pre-commit hook (see sequence below), or the user’s explicit equivalent                       |
| Push / PR / full validation | Pre-commit once, then `pnpm gate:pre-push` once (or `git push`, which runs the pre-push hook) |

**Pre-commit** (fast local checkpoint — cheap checks only):

```text
pnpm lint-staged → regenerate JSON schemas (when @rpg/contracts Zod inputs change) → pnpm gate:fallow-health → pnpm gate:fallow-dupes
```

Commit message format is enforced in **commit-msg** (`commitlint`), after pre-commit succeeds.

**Pre-push** (broad affected correctness before sharing; single script):

```text
pnpm gate:pre-push   # gate:ci:quality → test:affected:gate (…[origin/main]) → coverage → gate:fallow-health:coverage → build
```

`pnpm build` excludes `@rpg/bench` (internal dev tooling). Use `pnpm build:bench`
when you need a production bundle of the bench app.

**CI** mirrors pre-push coverage and fallow checks on every PR, with affected
Turbo scope for typecheck, lint, and build (`gate:ci:quality`, `build:ci`). Skip hooks
locally only when necessary: `HUSKY=0 git commit` / `HUSKY=0 git push`.

### Approved work

**Completion:** **Plan complete** means every **mandatory** acceptance criterion is
implemented **and** verified at the stated production boundary. **Implementation complete**
and **verification complete** are separate. **Incomplete handoff** means mandatory items
remain partial, failed, blocked, or unverified—report accurately; that is not plan
complete. Status labels such as Partial or Blocked describe requirement state; they do
not satisfy completion.

**Checklist:** Derive mandatory vs optional criteria before substantive implementation;
maintain through execution (session summaries + plan frontmatter when used). Track
implementation and verification independently. Commits and hook success do not clear
outstanding mandatory criteria.

**Frontmatter** (`pending | in_progress | completed`): set `completed` only when linked
mandatory criteria are implemented **and** verified; otherwise `in_progress`. Push/PR
hook todos stay `pending` until the user requests that checkpoint. In-chat TodoWrite does
not replace plan frontmatter across sessions.

**Continuation:** Work through all approved unblocked mandatory requirements unless the
user requests a narrower slice/stop, a genuine blocker applies, a user decision is
required, or execution limits apply. A difficult harness, fixture, or successful commit is
not a standalone stop—investigate, preserve the requirement, continue other unblocked
work. User approval is required to **materially weaken or remove** an approved guarantee,
not for ordinary adjustments that preserve criteria. No weaker substitution of required
verification; equivalent existing coverage at the same boundary may suffice—see
[docs/agent-validation.md](docs/agent-validation.md#plan-execution).

**Plans:** One authoritative plan per initiative; frontmatter `todos` are the task
progress record agents and operators rely on. Remediation and review fixes edit that
plan — no separate closure plans. Do not auto-append `test:affected:collect → pre-commit →
gate:pre-push` to every phase; name commit/push milestones explicitly. Detail →
[docs/agent-validation.md](docs/agent-validation.md#one-plan-per-initiative).

## Test failures

Start with explicit Vitest file paths (see **Agent validation**). When many packages
might fail or the root cause is unclear, optionally run `pnpm test:affected:collect`
once to gather a durable inventory (`.tmp/test-affected-collect.log`). It is
diagnostic-only—not a pre-commit, pre-push, CI, or end-of-task gate.

Cluster collect output before editing:

- **Deterministic regression** — same assertion, repeats when that file runs alone.
- **Cascade** — import, setup, `beforeAll`, or provider failure. That is usually
  the highest-confidence shared cause. A widespread failure is not automatically
  the root cause.
- **Infrastructure** — MongoMemoryServer, worker SIGTERM, cancelled Turbo tasks,
  or timeouts while heavy packages run together. Rerun those files serially
  before treating them as product bugs. This matters most for MongoMemoryServer
  failures.
- **Suspected flake** — passes when that file runs alone. Do not batch-fix.

Do not add Vitest retries. Fix the highest-confidence shared cause. Distinguish rerun
**modes** (detail → [docs/agent-validation.md](docs/agent-validation.md#test-rerun-modes)):
narrow **diagnostic** reruns while fixing; **regression** on affected behavior after
implementation; **plan final verification** when approved scope names explicit suites—
diagnostic reruns do not replace the last. Attribute pre-existing failures only with
concrete baseline evidence; otherwise report **unresolved**. Do not report blocked or
unexecuted checks as passing. Run repository gates only on **commit/checkpoint** or
**push/PR/full validation** requests—not as the default follow-up to a clean collect.

## fallow (code health)

Use the `/fallow` skill for dead-code and duplication. For **complexity findings**,
follow [docs/complexity-remediation.md](docs/complexity-remediation.md) — metrics
signal investigation, not automatic extraction. Enforced numerics live only in
[`.fallowrc.json`](.fallowrc.json) `health`; pre-commit gates cyclomatic/cognitive
(`gate:fallow-health`); CRAP gates with Istanbul at pre-push/CI
(`gate:fallow-health:coverage`). Inline suppressions or `.fallowrc.json` tweaks
require **user consultation** (see canonical doc).

## Agent skills

| Skill                                                                                  | Use when                                                                                                                 |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| [`new-content-type`](.cursor/skills/new-content-type/SKILL.md)                         | Adding or auditing a top-level catalog content type (contracts, catalog, API, dashboard, integration manifest)           |
| [`spell-resolution`](.cursor/skills/spell-resolution/SKILL.md)                         | Spell resolution, effects, modeling, promotion, resolution UI                                                            |
| [`open5e-srd`](.cursor/skills/open5e-srd/SKILL.md)                                     | SRD 5.2 lookups via Open5e API v2 (`document__key=srd-2024` only)                                                        |
| [`srd-monster-authoring`](.cursor/skills/srd-monster-authoring/SKILL.md)               | Assess, review, and author SRD 5.2.1 monsters against shared creature, equipment, and spell-resolution models            |
| [`dev-bench`](.cursor/skills/dev-bench/SKILL.md)                                       | Capturing gaps and tickets via `pnpm bench`                                                                              |
| [`pr-review`](.cursor/skills/pr-review/SKILL.md)                                       | Structured PR review — SSOT drift, parallel paths, ownership, styling hacks, silent failures, wiring gaps                |
| [`directory-organization-audit`](.cursor/skills/directory-organization-audit/SKILL.md) | Directory organization strategy for crowded or misaligned folders — ownership, flat vs nested structure, move vs extract |
| [`orchestrate`](.cursor/skills/orchestrate/SKILL.md)                                   | Multi-agent workflow for Standard and Architectural work; Direct edits do not use it                                     |

Multi-agent work starts at `/orchestrate`. Status, gates, and evidence identity stay in [docs/agent-validation.md](docs/agent-validation.md).

Policy depth for content types → [`docs/content-types.md`](docs/content-types.md).

## Types

- Domain/DTO shapes are Zod schemas in `@rpg/contracts` — the single source of
  truth. Never redefine those shapes in apps (contracts-first).
- Prefer `Pick` / `Omit` / `Partial` / `extends` over duplicating type shapes.

## Constants

Extract a named constant when a literal is **shared semantic identity** (vocabulary
value, route key, rule copy, error code, content-type noun). Do not extract incidental
duplicates (test titles, log tags, one-off UI copy) or create constants merely to satisfy
dedup or complexity metrics; small usage does not exempt meaningful shared contracts. See
[architecture-ssot.md](docs/architecture-ssot.md) and [complexity-remediation.md](docs/complexity-remediation.md).

Closed vocabulary maps in `@rpg/contracts` use a two-layer pattern: `*_TERM`
(the set concept) plus `*_ENTRIES` (per-value labels). New `*_ENTRIES` maps
require a sibling `*_TERM` — see
[packages/contracts/docs/structure.md](packages/contracts/docs/structure.md#reference-vocabulary-gametermentry).

Catalog nouns such as `Species`, `Spells`, and `species` are already owned by
`CONTENT_TYPE_TERMS`. In a copy binding (`label`, a `*Label` / `*Title` /
`*Heading` / `*Placeholder` const, or a direct return from such a function),
call `getContentTypeTerm`, `getTermCollectionLabel`, or `getContentTypeSentenceForm`.
Do not introduce another string or local constant for that noun. The drift
ratchet and site-scoped exceptions are in
[docs/content-types.md](docs/content-types.md#catalog-content-type-terms-content_type_terms).

Other closed vocabulary (a spell school, a creature type, a damage type) comes from
that entry's `*_TERM` / `*_ENTRIES` map. Use `vocabularyTermLabel` or
`getTermSentenceForm`. Do not copy the label, and do not route it through
`CONTENT_TYPE_TERMS`.

## Storybook (dashboard)

No nested routers in `*.stories.tsx` (preview provides `MemoryRouter`) — [.cursor/rules/storybook-router.mdc](.cursor/rules/storybook-router.mdc). Port **6007**; primitives → `@rpg/ui` Storybook (`:6006`).

## Components

- Every component gets a `*.stories.tsx` (CSF3); logic-bearing or interactive
  components also get a `*.test.tsx`. Default placement is nested `__tests__/` /
  `__stories__/` — see [verification-artifacts.md](docs/verification-artifacts.md).
- **Dashboard** (`apps/dashboard`): `<name>.tsx` / `<name>.ts` — no `.client`
  suffix, no `'use client'` directive. The dashboard is a Vite SPA; modules are
  client-rendered by default. See
  [feature-structure.md](apps/dashboard/docs/feature-structure.md#components).
- **`@rpg/ui` and Next.js apps** (`apps/public`): interactive modules use
  `<name>.client.tsx` with `'use client'`; server-safe modules use `<name>.tsx`
  with no directive.
- Shared primitives live in `packages/ui` so both `dashboard` and `public` can
  consume them. Authoring detail → [packages/ui/README.md](packages/ui/README.md).
- Inline metadata (`·` between compact label segments): use
  `joinInlineMetadata` (strings) or `InlineMetadata` (JSX) — see
  [packages/ui/docs/inline-metadata.md](packages/ui/docs/inline-metadata.md).
  Do not hand-roll middle-dot separators in production code.
- Forms: prefer the schema-driven `<Form>` (`@rpg/ui/form`) — the only
  `react-hook-form`-aware surface — over hand-wiring primitives. Layer choice,
  the a11y contract, `size`/`width` tokens, and conditional fields are documented
  in [packages/ui/docs/forms.md](packages/ui/docs/forms.md). Dashboard feature
  `lib/` form modules (`*-form-fields`, `*-form-values`, …) →
  [apps/dashboard/docs/form-lib-conventions.md](apps/dashboard/docs/form-lib-conventions.md).
  **`kind: 'slot'` is last resort** — follow the decision tree in
  [.cursor/rules/form-slots.mdc](.cursor/rules/form-slots.mdc); register new slots in
  [apps/dashboard/docs/form-slot-register.md](apps/dashboard/docs/form-slot-register.md).
  Slot components must not use raw HTML form controls (use `@rpg/ui` primitives).
- Entity surfaces: do not add consumer-local spacing, typography, border, radius,
  alignment, divider, or chrome overrides to `EntityAnatomyHost`,
  `EntityCardStaticRenderer`, or `EntityCardDisclosureRenderer`. First determine whether the
  change belongs to the shared surface; genuine domain layout remains inside
  disclosure body `children`. Surface selection →
  [card-guide.md](apps/dashboard/docs/card-guide.md); ownership and enforcement →
  [entity-surfaces.md](apps/dashboard/docs/entity-surfaces.md).

## Accessibility

Target WCAG 2.2 AA. Vitest axe assertions (`itAxe` / `expectNoAxeViolations`)
run in **CI only** (`CI=true` or local `FORCE_AXE=1`); Storybook's axe-playwright
check and `eslint-plugin-jsx-a11y` run on every PR. Do not suppress axe rules globally.

## Styling conventions

Prefer **semantic, inspectable component styling** over abstracted Tailwind class
strings.

- **Design tokens:** Never hardcode colors or font sizes. Use established semantic
  tokens and typography roles. Components consume Layer 2 / Tailwind utilities only —
  never `--palette-*`. Prefer named surfaces (`bg-background`, `bg-muted`, `bg-sunken`,
  `bg-card`) over opacity modifiers (`bg-muted/30`) in new code. Field chrome: use
  `field-input-chrome.variants.ts`; do not ad-hoc disabled/muted stacks. Status tones:
  `neutral | info | success | warning | destructive` (Badge, SemanticText, …). Detail:
  [packages/ui/docs/design-tokens.md](packages/ui/docs/design-tokens.md).
- **Breakpoints:** Use the viewport scale and `@variant` syntax in
  [packages/ui/docs/breakpoints.md](packages/ui/docs/breakpoints.md); container
  steps such as `@lg` are a separate scale from `sm:` / `md:` / `lg:` / `xl:` / `2xl:`.
- **Semantic CSS:** Prefer descriptive BEM-style classes for reusable component anatomy,
  appearance, and states. Use `--modifier` wherever a class modifies an accompanying base
  class, regardless of prefix (`ui-card ui-card--subtle`, `text-style-score text-style-score--md`).
  Self-contained utilities keep hyphenated names (`text-style-caption`). The `ui-*` prefix
  denotes component ownership, not exclusive ownership of BEM. Keep definitions in the
  owning component's CSS or shared UI styles. Layer policy →
  [packages/ui/docs/semantic-style-layers.md](packages/ui/docs/semantic-style-layers.md);
  control migration shape →
  [packages/ui/docs/semantic-control-css.md](packages/ui/docs/semantic-control-css.md).
  Static layout custom-property contracts (`--rpg-*`, `--app-*`, master-detail caps) belong
  on the owning block or utility rule in that CSS — not as parallel Tailwind arbitrary-property
  stacks. Shell publisher table →
  [packages/ui/docs/semantic-css-migration.md#shell-ownership-frozen-at-p0](packages/ui/docs/semantic-css-migration.md#shell-ownership-frozen-at-p0).
- **Inline Tailwind:** Simple, local layout utilities (`flex`, `gap-3`, `min-w-0`, grid
  tracks, alignment) may remain directly in JSX when clearer than an abstraction.
- **Variants:** Use CVA and `*.variants.ts` only when resolving meaningful visual variants
  (tone, density, size, state, etc.). Do not create variant files merely to export static
  Tailwind strings or rename utility combinations.
- **Dashboard ESLint styling bans:** `apps/dashboard/eslint.config.js`
  (`dashboardSemanticStyleLayerGuards`, the picker action-row guard, and the drag-handle
  guard) blocks feature-level row-hover stacks, focus-ring stacks, remove-button class
  constants, and copied picker action-row literals. See
  [packages/ui/docs/semantic-style-layers.md](packages/ui/docs/semantic-style-layers.md).
- **Component ownership:** Prefer existing semantic primitives (`Card`, `Panel`, `Alert`,
  etc.) over recreating their chrome with border, background, padding, and radius utilities.
- **Typography:** Use `Text` / `text-style-*` roles rather than hand-rolled size, weight,
  and color combinations — see
  [packages/ui/docs/typography.md](packages/ui/docs/typography.md). Prefer established
  roles such as `supporting`, `caption`, and `label`; do not invent role-state combinations.

**Avoid styling indirection without meaningful reuse or behavior.** A class name should
communicate component purpose, anatomy, or state—not merely hide a Tailwind string in
another file.

## Feature boundaries

- Cross-cutting directory organization (decision model, move vs extract,
  crowding) → [docs/directory-organization.md](docs/directory-organization.md).
- Feature folder layout (`routes/`, `components/`, `hooks/`, `api/`, `lib/`, …) →
  [apps/dashboard/docs/feature-structure.md](apps/dashboard/docs/feature-structure.md).
- Cross-feature imports go only through the feature's `index.ts` barrel
  (ESLint-enforced). Detail →
  [apps/dashboard/docs/feature-conventions.md](apps/dashboard/docs/feature-conventions.md).
- Dashboard data access goes through TanStack Query, not ad-hoc `fetch` in
  components.
- Campaign availability reasons (inactive badges/alerts on authoring surfaces) →
  [apps/dashboard/docs/availability.md](apps/dashboard/docs/availability.md).

## Same-origin API

All apps sit behind one origin (see [docs/architecture.md](docs/architecture.md)).
Call the API with relative paths (`fetch('/api/...')`) — never hardcode an origin
or `localhost` port. Send the CSRF token header on state-changing requests
(POST/PUT/PATCH/DELETE).

## Auth model

The session is a host-only `httpOnly` cookie plus a readable CSRF token
(double-submit). Login/signup live **only** in the public app; the dashboard
gates itself via `GET /api/auth/me`. Don't read the session cookie in client code
or duplicate auth flows into the dashboard.

For local browser verification, use the dev proxy, root `.env.local` (`DEV_AGENT_*`), and [docs/agent-browser.md](docs/agent-browser.md).

## Secrets / RSC boundary

No secrets in client bundles. Respect the Next.js server/client boundary —
secret `process.env` access must stay out of `'use client'` modules (this is
what fallow's client-server-leak check guards).

## Git safety

Run `git status --short` before deleting anything. Never remove untracked files
or directories without explicit instruction.

## Documentation

Before closing a task, check whether any file in `*/docs/` needs updating. If
unsure, ask. Recommend a new doc when substantial work has no existing home.

SSOT ownership, duplicate authority vs missing integration vs orphaned exports,
and the pre-abstraction checklist → [docs/architecture-ssot.md](docs/architecture-ssot.md).
Vocabulary patterns → [packages/contracts/docs/vocab-ssot.md](packages/contracts/docs/vocab-ssot.md).
Directory organization principles →
[docs/directory-organization.md](docs/directory-organization.md).
Tests, stories, snapshots, and artifact-only helpers →
[docs/verification-artifacts.md](docs/verification-artifacts.md).

## Commits

Conventional Commits enforced by `commitlint` on commit-msg (see
[`commitlint.config.js`](commitlint.config.js)).

**Subject line only** unless the user asks for a body:

`<type>(<scope>): <subject>`

- **Whole header ≤ 100 characters** (`header-max-length`).
- **No trailing period** on the subject (`subject-full-stop`).
- **Subject:** lowercase; not Title Case, Sentence case, or ALL CAPS
  (`subject-case`).
- **Type:** lowercase (`feat`, `fix`, `chore`, …).
- **Scope:** feature area when it fits (`character`, `ui`, `dashboard`, …);
  omit only when truly cross-cutting.

Example: `feat(character): disclose starting-tier grants and gold bonus formulas`
