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
and [plain language](docs/agent-validation.md#plain-language-iso-24495-1) for
human-facing handoffs; report completion at the boundary actually met.

## Types and vocabulary

Zod in `@rpg/contracts` owns domain and DTO shapes. Derive narrower types from
the source. Use canonical term helpers for catalog nouns and closed vocabulary.
See [content-type terms](docs/content-types.md#catalog-content-type-terms-content_type_terms)
and [vocab Pattern A](packages/contracts/docs/vocab-ssot.md#pattern-a--identity-from-_entries).

## Safety

Client code uses relative `/api` URLs, CSRF on state-changing requests, and
TanStack Query for feature data access. ESLint and the CSRF guard own those
checks. Login and signup belong in the public app. The dashboard gates via
`GET /api/auth/me`. Never read the session cookie in client code or expose secrets
through client bundles. Browser checks use the
[dev proxy and DEV_AGENT settings](docs/agent-browser.md).

Run `git status --short` before deletion. Never delete untracked files or directories
without explicit instruction. Never suppress axe globally. Fallow configuration
changes and inline suppressions require user consultation.

## Read before editing

Open the named sections for the touched paths and affected consumers. Follow links
needed for the task. Broaden reads when scope expands or applicability is uncertain.

| Work                                         | Required route                                                                                                                                                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Approved plan or multi-slice work            | [Plan execution](docs/agent-validation.md#plan-execution), then applicable evidence and communication sections                                                                                                |
| Shared or second path, registry, abstraction | [Ownership](docs/architecture-ssot.md#four-prevention-problems) and [pre-abstraction checklist](docs/architecture-ssot.md#pre-abstraction-checklist-agents-and-reviewers)                                     |
| Component authoring or story                 | [Components](.cursor/rules/components.mdc); [dashboard Storybook](.cursor/rules/storybook-router.mdc)                                                                                                         |
| Feature code or move                         | [Features](.cursor/rules/features.mdc); [directory organization](docs/directory-organization.md)                                                                                                              |
| Visual structure or token choice             | [semantic style](packages/ui/docs/semantic-style-layers.md), [design tokens](packages/ui/docs/design-tokens.md), [typography](packages/ui/docs/typography.md), [breakpoints](packages/ui/docs/breakpoints.md) |
| Entity surfaces                              | [entity surfaces](apps/dashboard/docs/entity-surfaces.md) and [card guide](apps/dashboard/docs/card-guide.md)                                                                                                 |
| Forms                                        | [When to use which layer](packages/ui/docs/forms.md#when-to-use-which-layer); [form config](.cursor/rules/form-config.mdc); [slot rules](.cursor/rules/form-slots.mdc)                                        |
| Catalog type, label, or closed vocabulary    | `pnpm content-types:audit` plus [content-types](docs/content-types.md); [contracts structure](packages/contracts/docs/structure.md#where-to-put-new-modules)                                                  |
| Multi-agent work                             | [Orchestrate](.cursor/skills/orchestrate/SKILL.md). Direct edits do not use it                                                                                                                                |
| Operator- or user-facing agent prose         | [Plain language](docs/agent-validation.md#plain-language-iso-24495-1); [.cursor/rules/plain-language.mdc](.cursor/rules/plain-language.mdc)                                                                   |
| Failing tests                                | [Test failures](docs/agent-validation.md#test-failures)                                                                                                                                                       |
| Fallow or complexity finding                 | Fallow skill; [complexity remediation](docs/complexity-remediation.md)                                                                                                                                        |

## Styling conventions

Use semantic tokens and typography roles. Token-literal, axe, and primitive
ownership checks cover hardcoded colors, font sizes, and consumer chrome overrides.
Use WCAG 2.2 AA. Use schema-driven `Form` for forms and shared UI primitives for
controls.

Check affected documentation before handoff. Follow
[documentation ownership](docs/architecture-ssot.md#maintaining-policy-docs).
Agent doc links are checked by `pnpm docs:agent-links`.

## Agent skills

| Skill                                                                                  | Use when                                                          |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [`new-content-type`](.cursor/skills/new-content-type/SKILL.md)                         | Adding or auditing a top-level catalog content type               |
| [`spell-resolution`](.cursor/skills/spell-resolution/SKILL.md)                         | Spell resolution, effects, modeling, promotion, resolution UI     |
| [`open5e-srd`](.cursor/skills/open5e-srd/SKILL.md)                                     | SRD 5.2 lookups via Open5e API v2 (`document__key=srd-2024` only) |
| [`srd-monster-authoring`](.cursor/skills/srd-monster-authoring/SKILL.md)               | Assess, review, and author SRD 5.2.1 monsters                     |
| [`dev-bench`](.cursor/skills/dev-bench/SKILL.md)                                       | Capturing gaps and tickets via `pnpm bench`                       |
| [`pr-review`](.cursor/skills/pr-review/SKILL.md)                                       | Structured PR review                                              |
| [`directory-organization-audit`](.cursor/skills/directory-organization-audit/SKILL.md) | Directory organization strategy                                   |
| [`orchestrate`](.cursor/skills/orchestrate/SKILL.md)                                   | Multi-agent workflow for Standard and Architectural work          |

Multi-agent work starts at `/orchestrate`. Status, gates, and evidence identity stay in [docs/agent-validation.md](docs/agent-validation.md).

## Commits

`commitlint` on commit-msg enforces Conventional Commits
([`commitlint.config.js`](commitlint.config.js)). Use a subject line only unless
the user asks for a body. Add a feature scope when the change is feature-local.
