# AGENTS.md

Repository entry point. See [architecture](docs/architecture.md) for the system overview.

## Implementation principles

Find the owner and reuse it. Fix shared behavior at its boundary and sweep equivalent
consumers. Trace real production adoption across modes and unchanged consumers.
Approved requirements count even when absent from the diff. An export or test helper
alone does not establish adoption. Remove superseded competing paths. Preserve
intentional presentation adapters, scoped behavior, policy subsets, and documented
fallback classes under [Architecture SSOT](docs/architecture-ssot.md#four-prevention-problems).

Justify abstractions by the semantic boundary they own. A metric or a review comment
does not justify a new helper. Apply the
[pre-abstraction checklist](docs/architecture-ssot.md#pre-abstraction-checklist-agents-and-reviewers).
Expose failed writes and rejected states at the owning boundary. Keep success claims
grounded in evidence from the real consumer.

## Project stage

Dev-only, without production users or live data. Prefer direct schema changes.
Migration scripts, versioned transforms and dual-read paths require explicit user
direction. Workspaces are private. Prefer clean barrels and subpath exports over shims.
Update importers when renaming an export.

## Quality gate

Default to [focused validation](docs/agent-validation.md#default-normal-tasks).
Run repository hooks only at user-requested checkpoints. Defer pre-commit,
`pnpm gate:pre-push`, root `pnpm build`, and `pnpm coverage` during ordinary work.
Before a commit checkpoint, run typecheck/lint when TS/JS changed; pre-commit enforces
staged package ESLint and conditional `typecheck:affected` (`...[HEAD]`).
[Checkpoint details](docs/agent-validation.md#checkpoints-user-requested).

Do not weaken, drop, skip, or retry tests to obtain a pass. Run the approved
verification boundary and distinguish executed failures, missing runs, and actual
behavior verified. Report checks run and repository gates deferred.

## Approved work

Use [Plan execution](docs/agent-validation.md#plan-execution) for approved scope
and verification. Continue all mandatory unblocked work. Priority sets sequence.
Plan acceptance requires current verification and the
[applicable independent review](docs/agent-validation.md#independent-acceptance).
A self-check, completed todo, or passing command alone does not close the gate.
Use one plan per initiative and update its frontmatter from current evidence.
Follow [operator communication](docs/agent-validation.md#operator-communication)
and report completion at the boundary actually met.

## Types and vocabulary

Zod in `@rpg/contracts` owns domain and DTO shapes. Derive narrower types from
the source with `Pick`, `Omit`, `Partial`, or extension. Extract shared semantic identity and keep incidental duplicates local.
Use canonical term helpers for catalog nouns and closed vocabulary. See
[Catalog content-type terms](docs/content-types.md#catalog-content-type-terms-content_type_terms)
and [closed vocabulary patterns](packages/contracts/docs/vocab-ssot.md#pattern-a--identity-from-_entries).
When adding a term map, open [Reference vocabulary](packages/contracts/docs/structure.md#reference-vocabulary-gametermentry--vocabularyterm).

## Safety

Use relative `/api` URLs behind the common origin and send a CSRF header on
state-changing requests. Sessions use a host-only httpOnly cookie and a readable CSRF
token. Login and signup belong in the public app. The dashboard gates via
`GET /api/auth/me`. Never read the session cookie in client code or expose secrets
through client bundles or `'use client'` modules. Browser checks use the
[dev proxy and DEV_AGENT settings](docs/agent-browser.md).

Run `git status --short` before deletion. Never delete untracked files or directories
without explicit instruction. Never suppress axe globally. Fallow configuration
changes and inline suppressions require user consultation.

## Read before editing

Open the named sections for the touched paths and affected consumers. Follow links
needed for the task. Broaden reads when scope expands or applicability is uncertain.

| Work                                         | Required route                                                                                                                                                                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Approved plan or multi-slice work            | [Plan execution](docs/agent-validation.md#plan-execution), then applicable evidence and communication sections                                                                                                                                         |
| Shared or second path, registry, abstraction | [Ownership](docs/architecture-ssot.md#four-prevention-problems) and [pre-abstraction checklist](docs/architecture-ssot.md#pre-abstraction-checklist-agents-and-reviewers)                                                                              |
| Component authoring or story                 | [Components](.cursor/rules/components.mdc) for naming, stories, tests and accessibility; [dashboard Storybook](.cursor/rules/storybook-router.mdc) for dashboard stories                                                                               |
| Feature code or move                         | [Features](.cursor/rules/features.mdc), including feature boundaries and data access; [directory organization](docs/directory-organization.md) for moves and extractions                                                                               |
| Visual structure or token choice             | Relevant [semantic style](packages/ui/docs/semantic-style-layers.md), [design token](packages/ui/docs/design-tokens.md), or [typography](packages/ui/docs/typography.md) section; [breakpoints](packages/ui/docs/breakpoints.md) for responsive layout |
| Entity surfaces                              | [Entity surface ownership](apps/dashboard/docs/entity-surfaces.md) and the applicable [card guide](apps/dashboard/docs/card-guide.md) section                                                                                                          |
| Forms                                        | [When to use which layer](packages/ui/docs/forms.md#when-to-use-which-layer) plus the mechanism section; use [form config](.cursor/rules/form-config.mdc) and [slot rules](.cursor/rules/form-slots.mdc) for applicable dashboard work                 |
| Catalog type, label, or closed vocabulary    | New-content-type read tiers for a new type, or the applicable vocabulary route above. Read [contracts structure](packages/contracts/docs/structure.md#where-to-put-new-modules) when placing a new contract module                                     |
| Multi-agent work                             | [Orchestrate](.cursor/skills/orchestrate/SKILL.md). Direct edits do not use it                                                                                                                                                                         |
| Failing tests                                | [Test failures](docs/agent-validation.md#test-failures)                                                                                                                                                                                                |
| Fallow or complexity finding                 | Use the `/fallow` skill for dead code and duplication. Follow [complexity remediation](docs/complexity-remediation.md) for complexity findings                                                                                                         |

## Styling conventions

Use the styling routes above for the applicable owner. Use semantic tokens and typography roles. Never hardcode colors or font sizes,
override shared primitive or entity renderer chrome at a consumer, or add a variant
file solely to hide static classes. Use WCAG 2.2 AA. Use schema-driven `Form` for
forms and shared UI primitives for controls. Dashboard feature boundaries and
TanStack Query apply to both direct agents and assigned workers.

Check affected documentation before handoff. Follow
[documentation ownership](docs/architecture-ssot.md#maintaining-policy-docs).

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
