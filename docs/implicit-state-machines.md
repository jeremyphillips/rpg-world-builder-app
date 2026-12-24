# Implicit state machines (inventory)

Cross-cutting catalog of lifecycle behavior encoded as status fields, phase enums,
boolean composites, and multi-step workflows—not formal state-machine types.

Operator plan `implicit_state_machine_audit` (Cursor `.cursor/plans/`, not versioned)
covers proof execution and classification follow-up for machines marked `code` above.

## How to read this document

| Column                  | Meaning                                                                                                                                      |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **States**              | Admission-only enums, explicit phases, or inferred flag composites                                                                           |
| **Owner**               | Primary module that performs transitions                                                                                                     |
| **Guards**              | What is supposed to block illegal transitions                                                                                                |
| **Concurrency / retry** | Known races, idempotency, or client retry surfaces                                                                                           |
| **Evidence**            | `holds` (guards adequate in scope), `test` (existing test), `code` (static reachability only), `latent` (transition not wired in production) |

### Retry defaults (client)

- TanStack Query queries: `retry: false` in `apps/dashboard`, `apps/public`, and
  `apps/bench` `createQueryClient()`.
- Mutations: library default (no automatic retry). User retries, idempotency keys,
  and best-effort `void` publishes are the main replay paths.

### Evidence tiers (audit)

1. **Proven** — existing test or integration race documents persisted outcome.
2. **Code-evidenced** — production call graph shows reachable invalid or split state;
   execution proof may still be pending.
3. **Latent** — machine exists in schema or code but no live transition owner.

## Executive summary

This audit classified **59** implicit machines across API persistence, client UX, and
contracts/tools inventory tables (**36 holds**, **21 invalid reached**, **2 latent**).

**Holds** — intended transitions are guarded or covered by tests; races either resolve to
documented outcomes (`lost_race`, idempotent replay) or stay benign.

**Invalid reached** — production paths can persist undesirable or split state, or accept
replay surfaces without full idempotency. **R1–R17**, **R19–R23** now have execution proofs
(see [Proven invalid transitions (execution)](#proven-invalid-transitions-execution)); treat
those rows as confirmed behavior, not open static guesses.

**Latent** — schema or helpers exist but no live owner sets the transition (`Campaign
active`/`archived`, dev proxy routing).

Highest-impact confirmed API gaps: invite list **R3** (500 on lazy expiry loss), accepted-invite
resend **R1**, delivery on terminal invites **R2**, homebrew demote/PATCH races **R5–R6**,
duplicate-content race **R7**, media reclaim/deleting **R8**, campaign-create rollback **R9**,
roster/vital **R12** LWW, JWT-after-logout **R11**.

Client create/handoff races (**R19–R23**, **R16**, **R20**) and overlapping name generation
**R17** are proven; several are UX-acceptable with manual retry.

**Still code-evidenced without execution proof:** **R18** (bench ticket/epic LWW, `seed-epics`
parallel runs) plus a few unnumbered cascades (admin user delete, NPC create without client
idempotency, documented create handoff failure, realtime cache drift).

No production code changes were made in this classification pass; proof tests extend API
coverage for **R12**, **R14**, and **R15**.

---

## API and persistence

| Machine                                   | States                                                                               | Owner                                                                                                                | Guards                                                                                                                         | Concurrency / retry                                                                   | Evidence                                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Campaign invite admission                 | `pending`, `accepted`, `expired`, `revoked`                                          | `apps/api/src/features/campaign-invite/campaign-invite.repository.ts`; accept in `accept-campaign-invite.service.ts` | CAS on `status: pending` for accept/revoke/rotate/expire; partial unique index on `(campaignId, normalizedEmail)` for `pending | accepted`                                                                             | Accept vs revoke race; lazy expiry TOCTOU; concurrent create → `11000` → generic `409` | `test` accept/revoke/idempotent re-accept; `test` R1/R3/R4 proof suite |
| Invite delivery                           | `pending`, `sent`, `failed` + `deliveryAttempts`                                     | `campaign-invite-delivery.ts`, repository `markInvite*`                                                              | None on invite `status` during delivery updates                                                                                | In-flight send can update terminal invite rows                                        | `test` R2 proof suite                                                                  |
| Campaign membership + relationship health | Derived `health` arms (`awaiting_assignment`, `ready`, `repair.*`, `integrity.*`, …) | `packages/contracts/src/rpg/campaign/membership/health.ts`; loader `load-campaign-member-relationship.lib.ts`        | Unique `(campaignId, userId)`; assignment CAS on `controlledCharacterId`                                                       | Read-derived health + write races → `lost_race` outcomes                              | `test` onboarding/assignment races                                                     |
| Incomplete member removal                 | Membership row + linked invites                                                      | `remove-incomplete-campaign-member.service.ts`                                                                       | Txn re-check `health === awaiting_assignment`; delete filter `controlledCharacterId: null`                                     | Competes with assignment completion                                                   | `test`                                                                                 |
| Campaign lifecycle                        | `draft`, `active`, `archived`                                                        | `apps/api/src/features/campaign/campaign.model.ts`                                                                   | Create uses model default `draft` only                                                                                         | —                                                                                     | `latent` (`active`/`archived` not set on create)                                       |
| Homebrew content status                   | `draft`, `published`                                                                 | `content-status.service.ts`, `content-write.service.ts`                                                              | Promote: `draft` + `updatedAt` CAS; patch: `status: existing.status`                                                           | Demote/delete: check-then-act; concurrent PATCH last-write-wins on body               | `test` sequential delete blocker; `test` R5–R6 proof suite                             |
| System content overlay                    | Overlay token / patch revision                                                       | `content-write.service.ts`, `packages/contracts/.../overlay-version.ts`                                              | `expectedOverlayVersion` predicate                                                                                             | Concurrent PATCH; PATCH vs reset                                                      | `test`                                                                                 |
| Content delete / demote blockers          | `allowed` / `blocked` / `deleted` / `demoted`                                        | `content-deletion.service.ts`, `content-status.service.ts`                                                           | Re-evaluate blockers on authoritative mutate                                                                                   | TOCTOU between check and write                                                        | `test` delete (sequential)                                                             |
| Media asset lifecycle                     | `ready`, `expired`, `deleting`                                                       | `apps/api/src/features/media/media.repository.ts`, `reclaim-expired-assets.ts`                                       | CAS `expired`→`deleting`; reconcile rejects non-`ready`                                                                        | Reclaim not started from API boot; stuck `deleting`; refCount without lifecycle check | `test` reclaim; `code` no production caller                                            |
| Media upload idempotency                  | Session + `(sessionId, idempotencyKey)`                                              | `media.service.ts`                                                                                                   | Unique idempotency index; same key + hash replay                                                                               | Concurrent first upload without key                                                   | `test` route idempotency                                                               |
| Character relationship edges              | `revision` + `details.lifecycle`                                                     | `character-relationship-mutation.ts`, repository                                                                     | `expectedRevision` on update/delete; txn for primary residence                                                                 | Create then record idempotency outside txn; unique `(kind, canonicalEndpointsKey)`    | `test` revision stale                                                                  |
| Roster + vital patches                    | Roster status + `changedAt`; vital blob                                              | `campaign-character-status.service.ts`, `character.service.ts`                                                       | Open participation filter on roster                                                                                            | Read-merge-write, no revision                                                         | `code` LWW                                                                             |
| Auth session (JWT)                        | Cookie present / valid JWT                                                           | `auth.controller.ts`, `require-auth.ts`                                                                              | Verify JWT + user exists                                                                                                       | Logout clears cookie only; token valid until expiry                                   | `test` cookie session                                                                  |
| CSRF double-submit                        | Cookie token vs header                                                               | `middleware/csrf.ts`, `packages/contracts/src/shared/csrf.ts`                                                        | Match on each mutation                                                                                                         | New token every `GET /api/auth/csrf`; overlapping mutations                           | `test` R10 API proof suite (client replay covered by API)                              |
| User registration                         | —                                                                                    | `auth.service.ts`                                                                                                    | Unique email; pre-check then create                                                                                            | Register succeeds, login fails → duplicate on retry signup                            | `test` duplicate register                                                              |
| Content duplication idempotency           | `(campaignId, idempotencyKey)` → entity                                              | `duplicate-content.service.ts`                                                                                       | Lookup then create then record; mismatch throws                                                                                | Concurrent same-key double create                                                     | `test` sequential replay; `test` R7 proof suite                                        |
| Admin user delete                         | Per-character delete cascade                                                         | `admin-user-delete.service.ts`                                                                                       | Blockers per character                                                                                                         | No wrapping txn for whole cascade                                                     | `code`                                                                                 |
| Campaign create                           | Campaign doc + owner membership + ruleset seed                                       | `create-campaign-persistence.lib.ts`                                                                                 | On failure after create: delete campaign only                                                                                  | Orphan owner membership if delete campaign fails partially                            | `code`                                                                                 |
| Notifications                             | `readAt`, `seenAt`, `archivedAt`, `version`                                          | `notification.repository.ts`                                                                                         | Dedupe upsert by `(recipientUserId, dedupeKey)` unique partial                                                                 | Find-then-create race on same dedupe key                                              | `test` concurrent assign dedupe; `code` upsert race                                    |
| Vocabulary ruleset patch                  | Snapshot + `updatedAt`                                                               | `vocabulary-set-patch-persistence.lib.ts`                                                                            | `updatedAt` CAS on update                                                                                                      | TOCTOU read vs write                                                                  | `test` stale_revision                                                                  |
| Onboarding gate                           | `complete`, `eligible`, `forbidden`, integrity errors                                | `load-campaign-onboarding-gate.lib.ts`                                                                               | Membership-scoped; reconnect rules                                                                                             | —                                                                                     | `test` idempotent reconnect                                                            |
| Assignment outcomes                       | `applied`, `idempotent`, `already_complete`, `lost_race`, `conflict`, …              | `complete-campaign-character-assignment.lib.ts`, contracts                                                           | Txn + CAS; reload on conflict                                                                                                  | Parallel initial completes                                                            | `test`                                                                                 |
| NPC create (participation + edges)        | Character + participation + edges                                                    | `npc.service.ts`                                                                                                     | Txn when edges present; else create + rollback delete on failure                                                               | No client idempotency key                                                             | `test` rollback path; `code`                                                           |
| Direct conversation                       | Conversation per `participantKey`                                                    | `conversation.repository.ts`                                                                                         | Duplicate key → fetch existing                                                                                                 | —                                                                                     | `test`                                                                                 |
| Dev Bench ticket                          | `backlog`, `up_next`, `in_progress`, `blocked`, `done`, `wont_do`                    | `apps/api/src/features/dev-bench/bench.service.ts`                                                                   | UI/business rules only; API free update                                                                                        | Status LWW; ticket key `$inc` atomic                                                  | `test` column/scoring unit                                                             |
| Dev Bench epic                            | `active`, `paused`, `done`                                                           | `epic.model.ts`                                                                                                      | Enum on schema                                                                                                                 | —                                                                                     | `test` contracts                                                                       |

Deep dive invite rules: [apps/api/docs/campaign-invites.md](../apps/api/docs/campaign-invites.md).

---

## Dashboard, public, and bench (client)

| Machine                          | States                                                                                                       | Owner                                                                                    | Guards                                                 | Concurrency / retry                                                                       | Evidence                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Form leave lifecycle             | `idle`, `blocked`, `confirming`, `discarding`, `cancelling`, `trusted`, `settled` + `dialogOpen`             | `apps/dashboard/src/lib/form-leave-lifecycle.lib.ts`, `use-unsaved-changes-confirm.tsx`  | `shouldPromptBeforeUnload`; router blocker + `pending` | Pending during submit resets blocker without dialog                                       | `test`                                                                        |
| Content save session             | `noop`, `saved`, access/body failure variants                                                                | `content-save-session.lib.ts`, `use-content-save-session.ts`                             | `inFlightRef`; access-before-body order                | Intentional access-saved / body-failed split                                              | `test` R13 proof suite                                                        |
| Content form persist / supersede | Attempt stamps, `ContentFormSubmitSuperseded`                                                                | `content-form-submit.ts`                                                                 | Stale attempt dropped                                  | Overlay stale after success                                                               | `test`                                                                        |
| Content publish flow             | `publishPending`, validation intent                                                                          | `use-content-publish-flow.ts`                                                            | Disabled while pending / wrong layer                   | —                                                                                         | `test` partial                                                                |
| Action dialog lifecycle          | `configure`, `validating`, `resolve`, `submitting`, `result`                                                 | `use-action-lifecycle.ts`                                                                | Footer disabled while `pending`; `retryFailed`         | —                                                                                         | `test`                                                                        |
| Auth bootstrap                   | Query `pending` / `success` / `error`                                                                        | `use-session.ts`, `auth-guard.tsx`                                                       | 401 → login; other errors → Retry                      | Query `retry: false`                                                                      | `test`                                                                        |
| Character builder session        | `scope_pending`, `hydrating`, `hydrate_failed`, `awaiting_restore`, `editing`, `submitting`, `submit_failed` | `decide-builder-session.ts`, `use-builder-session.ts`                                    | Ignore duplicate `submit` while `submitting`           | Navigate in `onSubmit` before `submit_success` → draft not cleared; no create idempotency | `test` duplicate submit; `test` R19 proof suite                               |
| Builder step readiness           | `notApplicable`, `blocked`, `ready*`, `complete` (contracts); visual `StepStatus`                            | `step-readiness.ts`, `builder-step-visual-status.ts`                                     | Resolution must be non-null for gated steps            | Catalog `loading` blocks step submit                                                      | `test`                                                                        |
| Builder graph change             | `proposal`, `graphChangeFeedback`                                                                            | `decide-builder-session.ts`, confirmation modal                                          | Editing phases only                                    | —                                                                                         | `test`                                                                        |
| Catalog load tri-state           | `loading`, `ready`, `failed`                                                                                 | Character builder shell, create routes                                                   | Shell blocks until ready                               | Manual refetch only                                                                       | `test`                                                                        |
| Media upload queue               | `queued`, `uploading`, `failed`, `ready`                                                                     | `use-media-uploads.ts`                                                                   | In-flight cap; abort on unmount                        | Retry reuses entry id as idempotency key                                                  | `test`                                                                        |
| Name generator page              | `idle`, `loading`, `success`, `error`                                                                        | `use-name-generator-page.ts`                                                             | Disabled while loading                                 | Overlapping `runGeneration` without generation token                                      | `test` R17 proof suite                                                        |
| Quick NPC modal                  | `setup`, `authoring`                                                                                         | `quick-npc-create-modal.tsx`                                                             | `authoringPending` blocks dismiss                      | Setup handoff vs in-modal authoring                                                       | `test` modal/form                                                             |
| Quick NPC authoring submit       | RHF `isSubmitting`, `isSuccess`; narrative recovery UI                                                       | `quick-npc-authoring-form.tsx`                                                           | Narrative before persist; handoff after persist        | Handoff fail leaves entity + open modal                                                   | `test` advisory; `test` R20 proof suite                                       |
| Organization create modal        | Create mutation pending + leave bridge                                                                       | `organization-create-modal.tsx`                                                          | `usePendingAwareOpenChange`; `ContentFormHost` leave   | Persist → deferred access → handoff                                                       | `test` validation; `test` R21 proof suite                                     |
| Location create modal            | `setup`, `details`; composition pending                                                                      | `location-create-modal.tsx`, `location-create-form.tsx`                                  | Building/settlement composition guards                 | Settlement partial districts; handoff fail                                                | `test` modal; `test` R22 proof suite; org shares R21 deferred-access resubmit |
| Nested create picker             | `idle`, `creating`, `resolvingCreatedTarget`                                                                 | `use-relationship-picker-nested-create.tsx`                                              | `nestedCreateBusy` blocks launches                     | Handoff fail → phase `creating` over existing entity                                      | `test` drawer blocked while busy; `test` R23 proof suite                      |
| Create setup sequence            | External decisions + set completion                                                                          | `@/lib/create-setup` (`useCreateSetupSequence`)                                          | External decision gates                                | —                                                                                         | `test` quick-create profile gating                                            |
| OnContentCreated handoff         | Persist succeeded → caller wiring                                                                            | `created-content-result.lib.ts`, [create-flow.md](../apps/dashboard/docs/create-flow.md) | Docs: do not re-persist on handoff failure             | —                                                                                         | `code` documented contract                                                    |
| Realtime / query cache           | Invalidation vs optimistic `setQueryData`                                                                    | Feature hooks, `realtime-provider.tsx`                                                   | Per-mutation                                           | Stale cache after failed handoff                                                          | `code`                                                                        |
| Bench board move                 | `idle`, `awaiting_confirm`, `mutating`                                                                       | `use-move-ticket-status.ts`                                                              | `shouldConfirmStatusMove` for blocked→done             | Double-click move races                                                                   | `test` confirm helper                                                         |
| Bench DnD                        | `idle`, `dragging`                                                                                           | `bench-board.tsx`                                                                        | Pointer distance threshold                             | —                                                                                         | `test` drop column                                                            |

---

## Contracts, catalog, and tools (pure / load-time)

| Machine                          | States                                              | Owner                                    | Guards                                   | Concurrency / retry             | Evidence                            |
| -------------------------------- | --------------------------------------------------- | ---------------------------------------- | ---------------------------------------- | ------------------------------- | ----------------------------------- | --- | ------ |
| Character build validation phase | `draft`, `stepSubmit`, `finalSubmit`                | `validate-character-build.ts`            | `choice_sets_loading` blocks step submit | Sync validation                 | `test`                              |
| Character build resolution       | `catalog`, `choices`, `loadout` each `unavailable   | ready                                    | blocked`                                 | `resolve-character-build.ts`    | Indexed catalog required            | —   | `test` |
| Source excerpt resolution        | `available`, `missing`, `restricted`, `unavailable` | `resolve-source-excerpt.ts`              | Policy + access gates                    | —                               | `test` catalog                      |
| Catalog overlay per row          | merged record vs `overlayFailures`                  | `resolve-catalog.ts`                     | Participant id on patch                  | `Promise.all` across types      | `test` integration                  |
| Catalog seed load                | parse success vs throw                              | `packages/catalog/src/*/index.ts`        | Zod at module init                       | Eager, synchronous              | `test` per domain                   |
| Name collection lazy load        | uncached → import → cached                          | `load-name-collection.ts`                | Manifest + schema                        | No in-flight dedup on same id   | `test` load; `code` parallel import |
| Narrative collection lazy load   | dynamic import                                      | `character-narrative-data`               | Zod in foundation module                 | Module loader may coalesce      | `test` composition                  |
| Name batch generation            | duplicate-avoidance loop                            | `generate-name-batch.ts`                 | `MAX_DUPLICATE_ATTEMPTS`                 | Per-slot retry only             | `test`                              |
| Dev proxy request                | route to app vs `502`                               | `tools/proxy/dev-proxy.mjs`              | Prefix order                             | No retry                        | `latent` (no automated tests)       |
| Bench CLI command                | success vs exit 1                                   | `tools/bench/src/cli.ts`                 | `CliError` codes                         | Single fetch, no retry          | `test` per command                  |
| `seed-epics`                     | skipped vs created per title                        | `tools/bench/src/commands/seed-epics.ts` | Normalized title set membership          | Parallel CLI runs can duplicate | `test`                              |

---

## Audit classification

Per-machine audit outcome (2025-12-24). **Invalid reached** cites risk IDs from execution
proofs or static reachability; **latent** means no production transition owner today.

### API and persistence

| Machine                                   | Classification      | Risk IDs (if invalid)        |
| ----------------------------------------- | ------------------- | ---------------------------- |
| Campaign invite admission                 | **invalid reached** | R1, R3, R4                   |
| Invite delivery                           | **invalid reached** | R2                           |
| Campaign membership + relationship health | **holds**           | —                            |
| Incomplete member removal                 | **holds**           | —                            |
| Campaign lifecycle                        | **latent**          | —                            |
| Homebrew content status                   | **invalid reached** | R5, R6                       |
| System content overlay                    | **holds**           | —                            |
| Content delete / demote blockers          | **holds**           | —                            |
| Media asset lifecycle                     | **invalid reached** | R8                           |
| Media upload idempotency                  | **holds**           | —                            |
| Character relationship edges              | **holds**           | —                            |
| Roster + vital patches                    | **invalid reached** | R12                          |
| Auth session (JWT)                        | **invalid reached** | R11                          |
| CSRF double-submit                        | **holds**           | —                            |
| User registration                         | **invalid reached** | R16                          |
| Content duplication idempotency           | **invalid reached** | R7                           |
| Admin user delete                         | **invalid reached** | — (unnumbered cascade)       |
| Campaign create                           | **invalid reached** | R9                           |
| Notifications                             | **holds**           | —                            |
| Vocabulary ruleset patch                  | **holds**           | —                            |
| Onboarding gate                           | **holds**           | —                            |
| Assignment outcomes                       | **holds**           | —                            |
| NPC create (participation + edges)        | **invalid reached** | — (unnumbered rollback path) |
| Direct conversation                       | **holds**           | —                            |
| Dev Bench ticket                          | **invalid reached** | R18                          |
| Dev Bench epic                            | **holds**           | —                            |

### Dashboard, public, and bench (client)

| Machine                          | Classification      | Risk IDs (if invalid)                           |
| -------------------------------- | ------------------- | ----------------------------------------------- |
| Form leave lifecycle             | **holds**           | —                                               |
| Content save session             | **holds**           | — (R13 documents intentional access/body split) |
| Content form persist / supersede | **holds**           | —                                               |
| Content publish flow             | **holds**           | —                                               |
| Action dialog lifecycle          | **holds**           | —                                               |
| Auth bootstrap                   | **holds**           | —                                               |
| Character builder session        | **invalid reached** | R19                                             |
| Builder step readiness           | **holds**           | —                                               |
| Builder graph change             | **holds**           | —                                               |
| Catalog load tri-state           | **holds**           | —                                               |
| Media upload queue               | **holds**           | —                                               |
| Name generator page              | **invalid reached** | R17                                             |
| Quick NPC modal                  | **holds**           | —                                               |
| Quick NPC authoring submit       | **invalid reached** | R20                                             |
| Organization create modal        | **invalid reached** | R21                                             |
| Location create modal            | **invalid reached** | R22                                             |
| Nested create picker             | **invalid reached** | R23                                             |
| Create setup sequence            | **holds**           | —                                               |
| OnContentCreated handoff         | **invalid reached** | — (documented handoff contract)                 |
| Realtime / query cache           | **invalid reached** | — (stale cache after failed handoff)            |
| Bench board move                 | **holds**           | —                                               |
| Bench DnD                        | **holds**           | —                                               |

### Contracts, catalog, and tools

| Machine                          | Classification      | Risk IDs (if invalid) |
| -------------------------------- | ------------------- | --------------------- |
| Character build validation phase | **holds**           | —                     |
| Character build resolution       | **holds**           | —                     |
| Source excerpt resolution        | **holds**           | —                     |
| Catalog overlay per row          | **holds**           | —                     |
| Catalog seed load                | **holds**           | —                     |
| Name collection lazy load        | **holds**           | —                     |
| Narrative collection lazy load   | **holds**           | —                     |
| Name batch generation            | **holds**           | —                     |
| Dev proxy request                | **latent**          | —                     |
| Bench CLI command                | **holds**           | —                     |
| `seed-epics`                     | **invalid reached** | R18                   |

**Totals:** 36 holds · 21 invalid reached · 2 latent (59 machines).

---

## Proven invalid transitions (execution)

Persisted outcomes confirmed by integration or focused client tests. These IDs are
removed from the open code-evidence queue below.

| ID  | Summary                                                                   | Proof                                                                                                        |
| --- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| R1  | Accepted invite past `expiresAt` cannot recover via resend                | `campaign-invite-implicit-state-machine.integration.test.ts`                                                 |
| R2  | Delivery marks `sent`/`failed` on non-pending invites                     | `campaign-invite-implicit-state-machine.integration.test.ts`                                                 |
| R3  | Lazy expiry vs accept can 500; fails whole pending-invite list            | `campaign-invite-implicit-state-machine.integration.test.ts`                                                 |
| R4  | Concurrent invite send / share-link rotation races                        | `campaign-invite-implicit-state-machine.integration.test.ts`                                                 |
| R5  | Homebrew demote wins after empty blocker check (TOCTOU)                   | `content-implicit-state-machine.integration.test.ts`                                                         |
| R6  | Homebrew PATCH body LWW under stable `status`                             | `content-implicit-state-machine.integration.test.ts`                                                         |
| R7  | Duplicate content concurrent same idempotency key                         | `content-implicit-state-machine.integration.test.ts`                                                         |
| R8  | Media reclaim latent caller; `deleting` stuck; refCount without lifecycle | `media-implicit-state-machine.integration.test.ts`, `media-implicit-state-machine.production-caller.test.ts` |
| R9  | Campaign create partial failure (membership survives failed rollback)     | `campaign-implicit-state-machine.integration.test.ts`                                                        |
| R10 | CSRF token rotation rejects stale mutation header                         | `auth-implicit-state-machine.integration.test.ts`                                                            |
| R11 | JWT valid after logout until expiry                                       | `auth-implicit-state-machine.integration.test.ts`                                                            |
| R12 | Roster/vital concurrent PATCH last-write-wins                             | `implicit-state-machine-api-proofs.integration.test.ts`                                                      |
| R13 | Coordinated save access/body split (intentional UX)                       | `content-save-session.test.ts`                                                                               |
| R14 | Relationship create concurrent same idempotency key → one edge            | `implicit-state-machine-api-proofs.integration.test.ts`                                                      |
| R15 | Notification concurrent dedupe upsert → one row (unique index)            | `implicit-state-machine-api-proofs.integration.test.ts`                                                      |
| R16 | Signup register without login                                             | `signup-form.test.tsx`                                                                                       |
| R17 | Name generator overlapping generations (last completion wins)             | `use-name-generator-page.test.tsx`                                                                           |
| R19 | Builder draft leak on navigate / submit_failed retry                      | `use-builder-session.test.tsx`, `decide-builder-session.test.ts`                                             |
| R20 | Quick NPC persist before handoff; second persist on handoff reject        | `client-implicit-state-machine.proof.test.ts`                                                                |
| R21 | Create modal deferred access / handoff failure resubmit                   | `create-with-deferred-campaign-access.test.ts`, `client-implicit-state-machine.proof.test.ts`                |
| R22 | Settlement create continues after district failures                       | `location-settlement-create-composition.lib.test.ts`                                                         |
| R23 | Nested create stays open when handoff ineligible                          | `use-relationship-picker-nested-create.test.tsx`                                                             |

---

## Code-evidenced risks (execution proof pending)

| ID  | Summary                                                              | Primary evidence                    |
| --- | -------------------------------------------------------------------- | ----------------------------------- |
| R18 | Bench ticket/epic status LWW; parallel `seed-epics` duplicate titles | `bench.service.ts`, `seed-epics.ts` |

Unnumbered items (static only; no focused race test yet): admin user delete cascade,
NPC create without client idempotency, OnContentCreated handoff failure contract, realtime
cache vs optimistic updates.

### Proof tests (campaign invite R1–R4)

Integration proofs live in
`apps/api/src/features/campaign-invite/campaign-invite-implicit-state-machine.integration.test.ts`.

| ID  | Test                                                                                                                                                                  |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | `keeps accepted status and rejects resend with duplicate-key conflict, not invite_already_accepted`                                                                   |
| R2  | `updates delivery fields on an accepted invite`; `updates delivery fields on a revoked invite`                                                                        |
| R3  | `throws 500 from expireInviteIfNeeded when markInviteExpired loses CAS to accept`; `fails the whole pending list when one stale row cannot be expired (Promise.all)`  |
| R4  | `allows only one concurrent first-time send; the other hits duplicate-key conflict`; `rotates twice under concurrent share-link; last token hash wins in persistence` |

### Proof tests (homebrew content R5–R7)

Integration proofs live in
`apps/api/src/features/content/lib/content-implicit-state-machine.integration.test.ts`.

| ID  | Test                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------- |
| R5  | `can persist draft status while a campaign NPC still references the class (demote wins race after empty blocker check)` |
| R6  | `applies concurrent PATCH bodies with last-write-wins; both writers succeed without stale_revision`                     |
| R7  | `can create two draft copies when duplicate requests race before idempotency is recorded`                               |

### Proof tests (media R8)

Static caller audit (unit):

`apps/api/src/features/media/media-implicit-state-machine.production-caller.test.ts`

| ID  | Test                                                                                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| R8  | `does not reference reclaimExpiredAssets from API bootstrap (index.ts)`; `has no production caller of reclaimExpiredAssets under apps/api/src` |

Integration proofs live in
`apps/api/src/features/media/media-implicit-state-machine.integration.test.ts`.
Existing reclaim happy-path coverage:
`apps/api/src/features/media/lib/reconcile-content-media.test.ts`
(`reclaimExpiredAssets` › `reclaims expired unreferenced assets without requiring a browser cancel`).
Reconcile rejects `deleting` assets:
`reconcile-content-media.test.ts` › `rejects assets claimed for deletion`.

| ID  | Test                                                                                                                                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| R8  | `leaves lifecycle at deleting when file removal fails during reclaim`; `increments referenceCount on a deleting asset without checking lifecycle` |

### Proof tests (campaign create R9)

Integration proofs live in
`apps/api/src/features/campaign/campaign-implicit-state-machine.integration.test.ts`.

| ID  | Test                                                                                 |
| --- | ------------------------------------------------------------------------------------ |
| R9  | `keeps owner membership when rollback campaign delete fails after membership insert` |

### Proof tests (auth CSRF + session R10–R11)

Integration proofs live in
`apps/api/src/features/auth/auth-implicit-state-machine.integration.test.ts`.

| ID  | Test                                                                                                                                                                                                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R10 | `rejects a mutation that still sends a stale CSRF header after GET /api/auth/csrf rotated the cookie`; `issues a new CSRF token on every GET /api/auth/csrf so overlapping client-held tokens can drift` |
| R11 | `clears the session cookie on logout while the JWT still verifies until expiry`                                                                                                                          |

### Proof tests (roster, relationships, notifications R12–R15)

Integration proofs live in
`apps/api/src/features/implicit-state-machine-api-proofs.integration.test.ts`.

| ID  | Test                                                                                     |
| --- | ---------------------------------------------------------------------------------------- |
| R12 | `applies concurrent roster and vital patches with last-write-wins; both writers succeed` |
| R14 | `returns the same edge when two concurrent creates share an idempotency key`             |
| R15 | `persists at most one notification when two concurrent upserts share a dedupe key`       |

Related notification integration (assign dedupe, not upsert race):
`campaign-member-assigned-notification.integration.test.ts` ›
`creates at most one assigned notification per membership under concurrent initial completes`.

### Proof tests (dashboard and public client — prove-client-retries)

Commands (from repository root):

```bash
cd apps/dashboard && pnpm exec vitest run \
  src/features/character/session/__tests__/use-builder-session.test.tsx \
  src/features/content/lib/forms/shells/session/content-save-session.test.ts \
  src/features/media/hooks/use-media-uploads.test.tsx \
  src/features/name-generator/hooks/use-name-generator-page.test.tsx \
  src/test/client-implicit-state-machine.proof.test.ts \
  src/features/content/lib/campaign-access/create-with-deferred-campaign-access.test.ts \
  src/features/content/locations/lib/create/composition/location-settlement-create-composition.lib.test.ts \
  src/features/content/lib/relationship/nested-create/use-relationship-picker-nested-create.test.tsx

cd apps/public && pnpm exec vitest run src/features/auth/components/signup-form.test.tsx
```

| ID  | Test file                                            | Test                                                                                                                                                                                           |
| --- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R13 | `content-save-session.test.ts`                       | `reports body failure after access saves`                                                                                                                                                      |
| R17 | `use-name-generator-page.test.tsx`                   | `lets overlapping generations finish out of order so the last completion wins (R17)`                                                                                                           |
| R19 | `use-builder-session.test.tsx`                       | `leaves the builder store draft when unmount cancels submit_success after persist resolves (R19)`; `retains draft in submit_failed when onSubmit throws so a resubmit can persist again (R19)` |
| R19 | `decide-builder-session.test.ts`                     | `ignores duplicate submit while submitting`; `returns submit_failed without clearing the store draft`                                                                                          |
| R20 | `client-implicit-state-machine.proof.test.ts`        | `persists before handoff and allows a second persist when onCreated rejects (R20)`                                                                                                             |
| R21 | `create-with-deferred-campaign-access.test.ts`       | `returns deferredAccessFailed when PATCH fails`; `invokes mutateAsync again when create is retried after deferred access failed (R21)`                                                         |
| R21 | `client-implicit-state-machine.proof.test.ts`        | `allows a second create when handoff rejects after deferred access succeeds (R21)`                                                                                                             |
| R22 | `location-settlement-create-composition.lib.test.ts` | `continues after district failures without throwing once the settlement exists`                                                                                                                |
| R23 | `use-relationship-picker-nested-create.test.tsx`     | `keeps nested create open and rejects when handoff is ineligible`                                                                                                                              |
| R16 | `signup-form.test.tsx`                               | `does not complete signup when register succeeds but login fails (R16)`                                                                                                                        |
| —   | `use-media-uploads.test.tsx`                         | `retries failures with the same idempotency key and retains successful files`                                                                                                                  |

R10 client concurrent CSRF mutation replay: not duplicated here; API integration in
`auth-implicit-state-machine.integration.test.ts` is the authoritative proof.

---

## Machines that hold (in scope)

Guards or tests cover the intended transitions for the owning boundary:

- Invite accept (email, pending CAS, transaction, idempotent re-accept).
- Invite accept vs revoke winner aligns membership (`campaign-relationship-invariants.integration.test.ts`).
- Incomplete member removal vs assignment (transaction + `controlledCharacterId: null` delete).
- System overlay PATCH/reset (`stale_revision`).
- Relationship update/delete revision CAS.
- Vocabulary patch `updatedAt` CAS.
- Builder: no duplicate submit while `submitting`.
- Nested create: launch blocked while busy.
- Create modals: dismiss blocked while `pending` (`usePendingAwareOpenChange`).
- Content save: `inFlightRef`; form persist attempt supersession.
- Media upload retry: stable idempotency key per queue entry.
- Auth bootstrap: query retry off; 401 handled distinctly from network errors.
- NPC create with edges: transactional atomicity when transactions enabled.

---

## Maintaining this inventory

When adding a new lifecycle field or multi-step workflow:

1. Add a row to the appropriate table with states, owner, guards, and concurrency notes.
2. Link the authoritative policy doc or feature README if one exists.
3. Add or cite a test that exercises the transition boundary when behavior is
   concurrency-sensitive.

Run `pnpm docs:agent-links` after changing agent-linked docs if `AGENTS.md` or
other agent entry points link here.
