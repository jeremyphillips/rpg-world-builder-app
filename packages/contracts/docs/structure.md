# Contracts package structure

`@rpg/contracts` is organized into layers under `src/`. The RPG game domain uses
five layers with **downward** imports (see dependency rules below). The root
barrel (`src/index.ts`) re-exports `shared/` plus everything under `rpg/` so
existing `import { … } from '@rpg/contracts'` usage stays unchanged.

Cross-cutting directory principles →
[directory-organization.md](../../../docs/directory-organization.md).
Test placement →
[verification-artifacts.md](../../../docs/verification-artifacts.md).

### Domain policy map (actions, traits, grants)

| Topic                                           | Authoritative doc                                                                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Action kinds, sections, presets, save rows      | [action-architecture.md](./action-architecture.md)                                                                                         |
| Trait templates, preset inventory, acquisition  | [creature-trait-inventory.md](./creature-trait-inventory.md) (inventory) + action/trait architecture docs (policy)                         |
| Envelope, save host dispositions, spell adapter | [effect-resolution/README.md](./effect-resolution/README.md)                                                                               |
| Runtime sources, cohort, builder reducers       | [runtime-resolution-boundaries.md](./runtime-resolution-boundaries.md), [character-builder-resolvers.md](./character-builder-resolvers.md) |
| Extension walkthroughs (actions, traits, grants) | [mechanics-extension-walkthroughs.md](./mechanics-extension-walkthroughs.md)                                                                 |
| Export surface and dependency edges             | This file, [architecture-ssot.md](../../../docs/architecture-ssot.md), `src/export-surface.test.ts`                                        |

**Dev Bench** (`dev-bench/`) is isolated for the local workbench product — import
`@rpg/contracts/dev-bench` explicitly. **Name generator** (`name-generator/`) is
isolated experimental naming contracts — import `@rpg/contracts/name-generator`
explicitly. **Character narrative** (`character-narrative/`) is isolated
generator contracts — import `@rpg/contracts/character-narrative` explicitly.
**Public** (`public/`) is a scaffold for
future marketing/CMS contracts — import `@rpg/contracts/public` when added.

## Layer diagram

```text
packages/contracts/src/
  index.ts              # flat re-export of validation + form-copy + shared + rpg (not dev-bench, not public)

  validation/           # defineMessage primitive + tier-1 fieldValidationMessages
  form-copy/            # linguistic field copy (Choose placeholders, choice-count hints)
  shared/               # auth, user, roles, routes, errors, csrf, upload, assets
  rpg/
    vocab/              # closed-set game terms + open vocabulary set ids
    primitives/         # shared value types; semantic mini-packages; primitives/content/ admission boundary
    content/            # catalog content types (species, weapons, classes, …)
      lib/              # envelope/, capabilities/, lifecycle/, resolution/, grants/, …
      tables/           # shared column/cell primitives; levelProgression + general table envelopes
      classes/          # class body, spellcasting, subclasses
        spellcasting/   # spellcasting schema + slot progression tables
    runtime/            # stored character sheets + builder runtime (not catalog content)
      character/        # sheet schema, provenance, proficiencies, inventory
      character-builder/ # builder draft, context, choice/step orchestration
    character-builder/  # boundary-neutral builder wire contracts (step ids, issues, advisories, acquisition)
    campaign/           # campaign identity, templates, rules, selection, patches/
  platform/             # backward-compat shim → shared + rpg/campaign
  public/               # scaffold (marketing/CMS — future)
  dev-bench/            # Dev Bench tickets, epics (isolated)
```

```mermaid
flowchart BT
  validation["validation/"]
  shared["shared/"]
  campaign["rpg/campaign/"]
  runtime["rpg/runtime/"]
  content["rpg/content/"]
  primitives["rpg/primitives/"]
  vocab["rpg/vocab/"]
  index["index.ts barrel"]

  shared --> validation
  primitives --> validation
  content --> validation
  campaign --> shared
  campaign --> primitives
  campaign --> vocab
  runtime --> content
  runtime --> primitives
  runtime --> vocab
  runtime --> campaign
  content --> primitives
  content --> vocab
  primitives --> vocab
  shared --> primitives
  index --> shared
  index --> campaign
  index --> runtime
  index --> content
  index --> primitives
  index --> vocab
```

## Where to put new modules

| You are adding…                                                                           | Layer                                  | Example path                                                                                                                                          |
| ----------------------------------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| A shared validation message or message primitive                                          | `validation/`                          | `validation/messages.ts` (see [validation-messages.md](validation-messages.md))                                                                       |
| A closed id set with labels (and optional SRD text)                                       | `rpg/vocab/`                           | `rpg/vocab/sense.ts`, `rpg/vocab/weapon/property.ts`, `rpg/vocab/personal-name-component.ts`                                                          |
| A reusable value type used across content types                                           | `rpg/primitives/`                      | `rpg/primitives/dice.ts`, `rpg/primitives/money.ts`, `rpg/primitives/units.ts`, `rpg/primitives/authored-content.ts`                                  |
| Bibliographic provenance (documents, citations, excerpts, lineage)                        | `rpg/primitives/provenance/`           | `source-document-registry.ts`, `content-provenance.ts`, `resolve-source-excerpt.ts` — passages live in `@rpg/catalog/source-excerpts`, not in runtime |
| Coin-denominated price/value objects (catalog costs, formulas)                            | `rpg/primitives/`                      | `rpg/primitives/money.ts` — physical quantities stay in `units.ts`                                                                                    |
| Level bounds, tier-table validation, level-scoped authoring (cross-domain primitive)      | `rpg/primitives/level/`                | `level.ts`, `level-messages.ts`, `level-range-table.ts`, … — not under Character by consumer frequency                                                |
| Roll / effect-card composition primitives                                                 | `rpg/primitives/mechanics/`            | `roll.ts`, `effect-base.ts`, …                                                                                                                        |
| Catalog modeling status ladder, gaps, derivation                                          | `rpg/primitives/modeling/`             | `schema.ts`, `status.ts`, `gap-codes.ts`, …                                                                                                           |
| Sparse coin wealth grants (starting equipment, level 0 NPC wealth)                        | `rpg/primitives/`                      | `rpg/primitives/character-wealth-grant.ts` (re-exported from `rpg/content/lib/grants/wealth-grant.ts`)                                                |
| Shared proficiency grant/choice input schemas (content + campaign)                        | `rpg/primitives/proficiency/`          | `proficiency-grant-set.ts`, `typed-proficiency-grant-set.ts`, `character-creation-proficiency-rules.ts`                                               |
| Weapon mode form hints (authoring presentation from vocab labels + prose)                 | `rpg/content/equipment/`               | `weapon-mode-compatibility-messages.ts` — equipment authoring semantics, not a primitive concept                                                      |
| Inventory-row schemas, magic properties, mechanical effects (catalog item instances)      | `rpg/content/equipment/instance/`      | `instance.ts`, `magic-property.ts`, `normalize-equipment-instance.ts` — re-exported from `rpg/content/equipment/index.ts`                             |
| Catalog content type or its DTOs/patches                                                  | `rpg/content/`                         | `rpg/content/species/index.ts`, `rpg/content/organization/organization.ts`, `rpg/content/classes/index.ts`                                            |
| Shared content helpers (envelope, keys, cross-type policy)                                | `rpg/content/lib/`                     | `rpg/content/lib/envelope/envelope.ts`, `rpg/content/lib/grants/grants.ts`                                                                            |
| Structured facing documents, trait facing resolvers, heading notation                     | `rpg/runtime/facing/`                  | `facing-document.ts`, `resolve-trait-facing.ts`, `facing-reason.ts`                                                                                   |
| Resolved display names, publish identity gate, unresolved reference label                 | `rpg/primitives/identity/`             | `resolved-display-name.ts` (`publishAllowsIdentity`, `UNRESOLVED_REFERENCE_LABEL`)                                                                    |
| Domain-neutral action/transport envelopes (no RPG semantics)                              | `src/lib/`                             | `lib/action-validation.ts`, `lib/paginated-items.ts`, `lib/usage-guard-action-validation.ts`                                                          |
| Catalog type identity closed sets                                                         | `rpg/primitives/content/`              | `primitives/content/content-type-keys.ts`                                                                                                             |
| Usage reference + blocker wire model (character, catalog, rule arms)                      | `rpg/primitives/usage/`                | `catalog-usage-reference.ts`, `catalog-entity-usage-blocker.ts`, `usage-blocker.ts`, … — semantic mini-package                                        |
| Viewer–catalog character relationship wire envelope                                       | `rpg/primitives/`                      | `viewer-character-relationship.ts` — cross-layer wire shape; not a Character-named folder by consumption alone                                        |
| Campaign-specific max-level override / resolved level cap (policy)                        | `rpg/campaign/`                        | Campaign rules and patches — **consumes** Level primitives from `rpg/primitives/level/`                                                               |
| Vocabulary disable/result availability                                                    | `rpg/vocab/`                           | `vocab/vocabulary-disable-availability.ts`                                                                                                            |
| Equipment family URL path segments                                                        | `rpg/vocab/equipment/`                 | `vocab/equipment/family-path.ts`                                                                                                                      |
| Creature-like runtime primitives (PC, NPC, monster)                                       | `rpg/runtime/creature/`                | Family modules (`ability/`, `equipment/`, `proficiency/`, …) — see [runtime-resolution-boundaries.md](runtime-resolution-boundaries.md)               |
| A stored character sheet or builder runtime contract                                      | `rpg/runtime/`                         | `rpg/runtime/character/sheet.ts` — see [runtime-resolution-boundaries.md](runtime-resolution-boundaries.md)                                           |
| Campaign-scoped character relationship edges (envelope, kind registry, draft, projection) | `rpg/runtime/character-relationships/` | `relationship.ts`, `definitions.ts`, `draft.ts`, `projection.ts`, `commands.ts` — vocabulary in `rpg/vocab/character-relationship/`                   |
| Character narrative generator contracts (tokens, fragments, facts, composition plan)      | `character-narrative/`                 | `vocabulary.ts`, `relationship-facts.ts`, `schemas.ts` — import via `@rpg/contracts/character-narrative`                                              |
| Composed campaign-character wire DTOs (not campaign rules)                                | `rpg/runtime/campaign-character/`      | `npc-dtos.ts`, `pc-list-item-dto.ts`, `party-pc-list-item-dto.ts`                                                                                     |
| Campaign content resolution, play-actor scope, discovery                                  | `rpg/runtime/content-access/`          | `content-resolution-policy.ts`, `content-play-actor.ts`, `content-viewer-discovery.ts`                                                                |
| Campaign eligibility resolver orchestration                                               | `rpg/runtime/campaign-eligibility/`    | `resolve-character-campaign-eligibility.ts`                                                                                                           |
| RPG character list-card view models                                                       | `rpg/runtime/character/`               | `character-card-dtos.ts`                                                                                                                              |
| Campaign content viewer authorization model                                               | `rpg/campaign/`                        | `campaign-content-viewer.ts`                                                                                                                          |
| Campaign eligibility wire contracts (issues/warnings only)                                | `rpg/campaign/character/`              | `eligibility-contracts.ts`                                                                                                                            |
| Campaign invite schemas and DTOs                                                          | `rpg/campaign/invite/`                 | `invite.ts`, `dtos.ts`, `expiry-label.ts`, `unavailable-messages.ts`                                                                                  |
| Campaign onboarding wire DTOs and access gate                                             | `rpg/campaign/onboarding/`             | `dtos.ts`, `resolve-access.ts`                                                                                                                        |
| Viewer participation/state resolvers (recovery classification)                            | `rpg/campaign/viewer/`                 | `resolve-participation.ts`, `resolve-state.ts`                                                                                                        |
| Character participation, roster, assignment, eligibility                                  | `rpg/campaign/character/`              | `participation.ts`, `roster-state.ts`, `assignment-dtos.ts`, …                                                                                        |
| Serializable character-builder wire contracts (step ids, issues, advisories, acquisition) | `rpg/character-builder/`               | `step-ids.ts`, `validation-issue.ts`, `build-advisory.ts`, `acquisition.ts`, path→step helper — import via `@rpg/contracts/rpg/character-builder`     |
| Character acquisition channel/kind/ownership/scope (not builder entry wire)               | `rpg/runtime/character-acquisition/`   | Distinct from `rpg/character-builder/acquisition.ts` (builder entry discriminant)                                                                     |
| Campaign identity, templates, membership, ruleset patches                                 | `rpg/campaign/`                        | `rpg/campaign/campaign.ts`, `rpg/campaign/campaign-template.ts`, `rpg/campaign/patches/`                                                              |
| Campaign rule bodies (not catalog content types)                                          | `rpg/campaign/rules/`                  | `rpg/campaign/rules/starting-wealth.ts`                                                                                                               |
| Auth, session, upload, or API error shapes                                                | `shared/`                              | `shared/auth.ts`, `shared/errors.ts` — product-neutral only; do not park RPG view models here                                                         |
| Dev Bench ticket/epic schemas and input DTOs                                              | `dev-bench/`                           | `dev-bench/ticket.ts`                                                                                                                                 |
| Name generator conventions, collections, and generation                                   | `name-generator/`                      | `name-generator/naming-convention.ts`                                                                                                                 |
| Public marketing or CMS schemas                                                           | `public/`                              | (scaffold — add when needed)                                                                                                                          |

Nested folders are fine when a domain splits cleanly (e.g. `rpg/content/classes/`
for spellcasting + class body, `rpg/content/organization/` for organization catalog
contracts, `rpg/vocab/weapon/` for weapon term maps,
`rpg/vocab/organization/` for organization classification and authoring vocab,
`rpg/vocab/location/{region,building,connection}/` for location taxonomy and
connection kinds). Quarantined building-archetype research lives under
`rpg/vocab/location/building/` but is omitted from the public `location/index.ts`
barrel.

### `rpg/primitives/` organization

Top-level layout follows **semantic ownership**, not consumer domain (Character,
Weapon, Spell, …) or file count.

```text
primitives/
  <concept>.ts       # one cohesive reusable value or wire primitive
  <concept>/         # semantic mini-package — several modules, one lifecycle
  content/           # only currently demonstrated admission boundary
```

**Core invariant:** a folder is not justified because files share a noun, because
a higher layer frequently consumes the primitive, or because it was documented
there previously.

#### Current tree

Exact production layout under `packages/contracts/src/rpg/primitives/`:

```text
primitives/
  index.ts

  level/                         # mini-package
    index.ts
    level.ts
    level-messages.ts
    level-range-table.ts
    level-range-table-authoring.ts
    (+ *.test.ts — nested __tests__/ by default; see docs/verification-artifacts.md)

  usage/                         # mini-package
    catalog-usage-reference.ts
    catalog-entity-usage-blocker.ts
    character-usage-reference.ts
    usage-blocker.ts
    usage-blocker-source-key.ts
    rule-blocker.ts
    read-usage-blocker-source-key.ts
    preview-limits.ts

  proficiency/  mechanics/  modeling/

  content/
    content-type-keys.ts         # admission boundary only
    content-type-terms.ts        # catalog collection chrome (`CONTENT_TYPE_TERMS`)

  identity/                      # mini-package — resolved display names + publish gates
    resolved-display-name.ts

  rest-recovery.ts  activation-trigger.ts
  limited-use/                   # schema, describe, exhaustive notation
  money.ts  units.ts  wealth.ts  character-wealth-grant.ts
  viewer-character-relationship.ts
  dice.ts  dice-formula.ts  currency-formula.ts  area-geometry.ts
  standard-array.ts  standard-array-messages.ts
  authored-content.ts  versioned-template.ts  ruleset.ts
  prose.ts  number-format.ts  format-slug.ts  same-string-set.ts
  (+ *.test.ts for root modules — nested __tests__/ by default; see docs/verification-artifacts.md)
```

#### System ruleset identity (`primitives/ruleset.ts`)

`DEFAULT_SYSTEM_RULESET_ID` is the sole authoritative literal for the default **system
ruleset identity** (catalog version and content-id prefix). Use it only for explicit
default-system behavior (seed UI, disabled sentinels, fixtures)—not when campaign or
entity context is missing.

Runtime scope for reference resolution (e.g. `EquipmentCatalogScope`) comes from
authoritative host context (campaign record, `CharacterRulesScope`, `ContentFormCtx`).
Reference resolvers must not infer ruleset or campaign from catalog row order.

| Mechanism                                                                                                                                                                                                       | Where                                                                                                                                                 | Prevents |
| --------------------------                                                           | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------             | ---------------------------------------                                                                                                               |
| Campaign lookup                                                                      | [`apps/dashboard/src/lib/campaign-ruleset.lib.ts`](../../../apps/dashboard/src/lib/campaign-ruleset.lib.ts), [`use-campaign-ruleset-lookup.ts`](../../../apps/dashboard/src/lib/use-campaign-ruleset-lookup.ts) | Defaulting while campaigns load or fail                                                                                                               |
| Content form gate                                                                    | [`useContentFormOptions`](../../../apps/dashboard/src/features/content/lib/form-options/content-form-options.ts)                                                                                                | `classes[0]?.rulesetId` sampling                                                                                                                      |
| Grant / sheet scope helper                                                           | [`content-form-equipment-reference-scope.lib.ts`](../../../apps/dashboard/src/lib/content-form-equipment-reference-scope.lib.ts)                                                                                | Empty `rulesetId` during unresolved ctx                                                                                                               |
| ESLint                                                                               | [`dashboardSystemRulesetLiteralGuard`](../../../apps/dashboard/eslint.config.js) (`Literal[value='srd-cc-5.2.1']` in production)                                                                                | Reintroduced inline default literal                                                                                                                   |

Explicit **permitted** uses of `DEFAULT_SYSTEM_RULESET_ID`: seed campaign settings UI
before patch load, disabled builder sentinel, standalone `CharacterRulesScope`, tests and
fixtures, and content ids of the form `srd-cc-5.2.1:slug` (identity in the id string, not
scope policy).

Weapon mode form hints live in `rpg/content/equipment/weapon-mode-compatibility-messages.ts`
(equipment authoring presentation — re-exported from `rpg/content/equipment/index.ts`).

There is **no** `character/` or `weapon/` folder under `primitives/`.

#### Standalone root files (`<concept>.ts`)

Use a root file when one module (or a tight pair such as `foo.ts` + `foo-messages.ts`)
expresses a single reusable concept: dice, wealth, authored-content body fields,
viewer–catalog relationship wire shapes, and similar value/wire primitives.

Do **not** add `helpers/`, `utils/`, `domains/`, `values/`, or `systems/` under
`primitives/`.

#### Semantic mini-packages (`<concept>/`)

Use a subfolder when **several modules collaborate on one independently nameable
concept with a shared lifecycle**. Current examples:

| Folder         | Owns                                                                                         |
| -------------- | -------------------------------------------------------------------------------------------- |
| `level/`       | Numeric tier bounds, validation messages, level-range tables, level-scoped authoring helpers |
| `usage/`       | Catalog/character usage references, blocker union, source keys, preview limits               |
| `proficiency/` | Proficiency grant/choice inputs and character-creation language rules                        |
| `mechanics/`   | Roll values and effect-card composition blocks                                               |
| `modeling/`    | Catalog modeling status ladder, gap codes, derivation helpers                                |

**Level is not a Character subdomain.** Campaign, content, runtime, and builder
all consume level primitives. Generic bounds and tier validation belong in
`level/`; campaign-specific max-level **policy** belongs in `rpg/campaign/` and
imports Level primitives.

**Folder revisit triggers (semantic — not file counts):**

- Several collaborating modules share one lifecycle → consider a mini-package.
- Root filename prefixes no longer communicate hierarchy → audit for a mini-package or rename.
- Independent sub-responsibilities emerge within a flat group → shallow split _inside_ an existing mini-package when membership is clear.
- A third related file **prompts review**; it does not automatically justify a new folder.

#### Admission boundary (`primitives/content/`)

`content/` is the **only currently demonstrated** admission boundary in this tree.
It holds catalog **identity** primitives — closed sets and keys that lower layers
(`rpg/vocab/`, other `rpg/primitives/` modules) may reference **without**
importing the Content domain layer (`rpg/content/`). Schemas, behavior, and DTO
composition stay in `rpg/content/`.

Add another boundary folder only when dependency evidence establishes a **distinct**
lower-layer contract that cannot be represented clearly as a root primitive or
semantic mini-package.

#### Character-named paths — do not create by default

Do **not** create `primitives/character/` (or revive it) unless a **coherent
Character primitive family** exists: multiple modules whose **meaning** is
Character-domain-specific, not merely consumed by character flows. Difficulty naming
one file at root is not sufficient.

Never nest by consumption alone: `level/`, `proficiency/`, `money`, `wealth`,
`standard-array`, `dice`, `mechanics/`, `modeling/`, and similar cross-domain
concepts stay independent.

#### Authoring presentation — not primitives by default

Domain-specific **authoring presentation** that composes vocab labels with generic
formatting (`prose`, slug helpers, etc.) belongs in the owning **content,
campaign, or runtime** module — not in `primitives/` — unless dependency evidence
shows a lower layer that **cannot legally import** that domain.

**Ownership test:**

```text
Does the module describe a primitive concept?
  └─ No → not primitives/ by default

Does it describe domain authoring semantics (e.g. equipment weapon form hints)?
  └─ Yes → owning content/campaign/runtime module

Can all production consumers legally depend on that domain layer?
  ├─ Yes → place there (e.g. weapon mode hints → rpg/content/equipment/)
  └─ No  → identify the lower-layer consumer; do not default to primitives/
```

Before moving presentation out of `primitives/`, confirm `rpg/vocab/**` does not
import the module — never introduce `vocab → content` to fix folder semantics.
Content should import vocab labels and own the formatter.

Mechanical ease and barrel stability alone are **not** reasons to keep authoring
copy in `primitives/`.

#### Cross-layer wire shapes

Wire envelopes referenced by both `rpg/content/` and `rpg/campaign/` (without
either importing the other) belong in `rpg/primitives/` as **precisely named root
files** or semantic mini-packages — not under `rpg/content/lib/` and not under
consumer-named folders such as `character/`.

### `rpg/campaign/` folder ownership

Root keeps core identity (`campaign.ts`), templates, selection, overview DTOs,
resolved-rules facade (`campaign-rules.ts`), content discovery authz
(`campaign-content-viewer.ts`), and `is-campaign-manager.ts`. Domain subfolders
meet the 2–3 module threshold; do not add `lib/`, `utils/`, or `helpers/`.

| Folder        | Owns                                                                                                                                                                                 | Not allowed                                                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `invite/`     | Invite entity schemas, invitee/admin DTOs, expiry labels, unavailable messages                                                                                                       | Shared id/token primitives (`shared/campaign-invite-id`); onboarding access; viewer recovery; character assignment                                 |
| `viewer/`     | Coarse `participationState` resolver; actionable `viewerState` / recovery reasons; open-roster filter for viewer resolution                                                          | Content discovery authz (`ContentViewer`); overview roster labels; onboarding GET/POST access gate; character assignment/eligibility; invite flows |
| `onboarding/` | Onboarding wire DTOs; `resolveCampaignOnboardingAccess` + access result schemas                                                                                                      | Viewer state derivation; invite accept DTOs; character eligibility issue unions; overview member badges                                            |
| `character/`  | Character participation records; open-participation predicate; assignment DTOs/errors; eligibility wire contracts; character access DTOs/helpers; roster state; update-roster inputs | Campaign identity; invite lifecycle; viewerState derivation; content `ContentViewer`; onboarding access gate                                       |
| `patches/`    | Authoring patch schemas (unchanged)                                                                                                                                                  | Resolved runtime rules facade                                                                                                                      |
| `rules/`      | Constituent rule modules e.g. starting-wealth (unchanged)                                                                                                                            | Composed `campaign-rules.ts` facade — stays at root                                                                                                |

**Hard rule:** `viewer/` is membership + open roster → viewer classification, not
“anything a human viewer sees.” `campaign-content-viewer.ts` stays at root because
content discovery authz is a separate concept from recovery `viewerState`.

### `rpg/content/lib/` folder ownership

`lib/index.ts` re-exports barrels; spine modules live in named subfolders — not as
flat `lib/*.ts` files (except `ability-score-requirements.ts`, a cross-equipment helper
until a dedicated home is admitted). Catalog type terms re-export from
`rpg/primitives/content/content-type-terms.ts`. Requirement expressions live in
`rpg/content/feat/requirement-expression.ts`; multiclass eligibility validation in
`rpg/runtime/character-builder/progression/multiclassing-validation.ts`. Equipment and skill
proficiency compact display lives under `rpg/content/equipment/` and
`rpg/content/skill-proficiency/`.

| Folder / area      | Owns                                                                                          | Not allowed                                                       |
| ------------------ | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `envelope/`        | Catalog envelope, `content-key`, draft/store input schemas, homebrew summary                  | Domain grants; resolution envelope                                |
| `capabilities/`    | `content-type-capabilities`, `content-access-capabilities`                                    | Lifecycle deletion; campaign access resolution                    |
| `provenance/`      | Provenance reconcile + schema parity                                                          | Runtime facing; grants                                            |
| `validation/`      | Validation intent, issues, catalog reference edges, resolution policy                         | Envelope field definitions                                        |
| `usage/`           | `content-usage`, character/organization content references                                    | Campaign access bulk APIs                                         |
| `lifecycle/`       | Deletion, duplication, `catalog-lifecycle`                                                    | Campaign access                                                   |
| `grants/`          | Grant payloads, pool choices, grant validation messages, trait display helpers                | Equipment/skill compact display; connection eligibility           |
| `resolution/`      | Content-neutral effect envelope (`effectResolutionSchema`) — see vertical subfolders below    | Spell progression, spell attack types, projectiles, monster kinds |
| `relationship/`    | Cross-content projection registry, location-connection eligibility, org↔location family rules | Mongo reference-path descriptors; campaign access visibility      |
| `campaign-access/` | Resolved campaign access fields, bulk access, viewer↔character relationships on content       | Content deletion/usage lifecycle; grant mechanics                 |
| `saving-throw/`    | Host-neutral save method + `dcSource` schemas                                                 | Spell-only attack assembly                                        |
| `system-overlay/`  | Catalog overlay reconcile, identity rows, participant policies                                | Raw envelope fields                                               |

**`resolution/` vertical folders:** `envelope/` (schema, effect context, id alloc),
`outcomes/`, `selection/`, `requirements/`, `envelope-save/`, `facing/` (neutral
formatters). Root `resolution/validation-messages.ts` holds shared catalog ids.

Domain subfolders meet the stable-responsibility threshold; do not add `utils/` or
`helpers/` under `lib/`.

Domain-local short names inside folders (e.g. `character/eligibility-contracts.ts`);
the `campaign/index.ts` barrel re-exports stable names for in-repo apps (api,
dashboard, …). “Consumers” means monorepo workspaces only — not a published npm
API.

Named authored RPG records share `authoredContentBodySchema` from
`rpg/primitives/authored-content.ts` (`name`, optional rich-text `description`,
and optional `imageKey`). Persistence and ownership fields do not belong in this
primitive. Rules catalog bodies consume it through the existing
`contentBodyBaseSchema` alias; future campaign-owned world records and shipped
seed-entry contracts can compose the neutral primitive with their own envelopes.

Each layer has an `index.ts` barrel. Re-export new public symbols from that
barrel. The root barrel re-exports `shared/` and most `rpg/*` layers — **not**
`rpg/character-builder/` (use the subpath export so ownership stays visible).

## Dependency rules

Acyclic **downward** imports only — lower layers never import higher layers.

| Layer                    | May import                                                                                                                | Must not import                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `validation/`            | `validation/` only                                                                                                        | everything else                                                                            |
| `shared/`                | `validation/`, `shared/`, `rpg/primitives/`                                                                               | `rpg/vocab/`, `rpg/content/`, `rpg/runtime/`, `rpg/campaign/`                              |
| `rpg/vocab/`             | `validation/`, `rpg/vocab/`, `rpg/primitives/` (catalog identity + generic usage wire pieces only)                        | `rpg/content/`, `rpg/runtime/`, `rpg/campaign/`, `shared/`                                 |
| `rpg/primitives/`        | `validation/`, `rpg/vocab/`, `rpg/primitives/`                                                                            | `rpg/content/`, `rpg/runtime/`, `rpg/campaign/`, `shared/`                                 |
| `rpg/content/`           | `validation/`, `rpg/vocab/`, `rpg/primitives/`, `rpg/content/`                                                            | `rpg/runtime/`, `rpg/campaign/`, `shared/`                                                 |
| `rpg/runtime/`           | `validation/`, `rpg/vocab/`, `rpg/primitives/`, `rpg/content/`, `rpg/runtime/`, `rpg/campaign/`, `rpg/character-builder/` | `shared/`                                                                                  |
| `rpg/character-builder/` | `validation/`, `rpg/character-builder/`                                                                                   | everything else                                                                            |
| `rpg/campaign/`          | `validation/`, `rpg/vocab/`, `rpg/primitives/`, `rpg/campaign/`, `shared/`, `rpg/character-builder/`                      | `rpg/content/`, `rpg/runtime/`                                                             |
| `public/`                | `public/` only                                                                                                            | everything else                                                                            |
| `dev-bench/`             | `dev-bench/` only                                                                                                         | everything else                                                                            |
| `name-generator/`        | `validation/`, `vocab/`, `name-generator/` only                                                                           | everything else                                                                            |
| `index.ts` (barrel)      | `validation/` + `shared/` + `rpg/runtime/` + `rpg/campaign/` + `rpg/content/` + `rpg/primitives/` + `rpg/vocab/`          | `rpg/character-builder/`, `dev-bench/`, `name-generator/`, `public/` (use subpath exports) |

**Not enforced:** requiring `rpg/content/` to reach `rpg/vocab/` only via
`rpg/primitives/`. Content types legitimately import vocab schemas directly.

**Why `rpg/runtime/` may import `rpg/campaign/`:** the character builder runtime
consumes resolved campaign rules (`ResolvedCharacterCreationRules` extends the
resolved character-creation patch). Campaign never imports runtime, so the
graph stays acyclic.

Deep relative imports and barrel imports are both valid within the allowed graph.

**`src/lib/`** holds domain-neutral contracts and transport envelopes only (e.g.
action validation helpers, paginated list envelopes). Do not place catalog keys,
usage blockers, or other RPG-owned concepts in `src/lib/` merely because multiple
layers consume them — use the appropriate `rpg/primitives/` or layer module instead.

### `rpg/character-builder/` (dependency leaf)

Serializable character-builder identifiers and transport-safe shapes shared
across feature boundaries. Orchestration, validation functions, and draft
mutation live in `rpg/runtime/character-builder/`.

**Runtime verification layout:** under `rpg/runtime/`, every `*.test.ts` lives in
owner-local `__tests__/` beside its production module (not colocated at the same
depth). Cross-cutting character-builder fixtures live in
`character-builder/__tests__/fixtures/`. Monster breath and multiattack fixtures
live in `monster/__tests__/fixtures/`. Cross-boundary regressions sit at the
boundary they verify (for example play-actor builder matrix tests under
`character-builder/__tests__/`).

**Ownership:**

- **Belongs here** — stable IDs and schemas that cross API boundaries or are
  persisted without executing builder logic. Serialization alone is not
  sufficient; the shape must be meaningful outside runtime orchestration.
- **Does not belong here** — UI labels, descriptions, alert text, or
  presentation mappings.
- **Stays in `rpg/runtime/character-builder/`** — step orchestration, draft
  mutation, context assembly, finalize, resolvers. PC and Level 0 NPC standard
  arrays are separate campaign fields; runtime selects via
  `resolveBuilderStandardArray(context, level)`.
- **Stays in `rpg/campaign/`** — campaign character-assignment error union
  (`build_invalid` composes builder validation issues).

**Dependency leaf:** `rpg/character-builder/` must not import `rpg/runtime/`,
`rpg/campaign/`, `rpg/content/`, `shared/`, or `src/lib/`. Allowed: `validation/`
and internal `rpg/character-builder/` only. Do not re-export leaf symbols from
`rpg/runtime/character-builder/` onto the root barrel — app code imports
`@rpg/contracts/rpg/character-builder`.

**Current modules:** `step-ids.ts`, `validation-issue.ts`, `acquisition.ts`,
`build-advisory.ts`, `resolve-character-build-step-for-issue-path.ts`.

**Not this folder:** `rpg/runtime/character-acquisition/` owns acquisition
channel/kind/ownership/scope — different concept from builder entry
`acquisition.ts` here.

**Migration test** — before moving a type here, all three must be yes:

1. Is it stable enough to form a contract?
2. Is it consumed outside runtime? (at least one legitimate non-runtime consumer)
3. Can it be understood without executing builder orchestration?

**Layer admission** — new contracts in `rpg/character-builder/` must have a
concrete consumer outside `rpg/runtime/character-builder/`. Anticipated reuse
alone is not sufficient.

**Validation issue targets** — `stepId`, `choiceSetId`, and `allowanceId` are
mutually exclusive on the wire shape. Migrate to a structured `reference` union
only when a [migration trigger](#future-validation-reference-migration-triggers)
fires — not preemptively.

Prefer `@rpg/contracts/rpg/character-builder` in app code — not the root barrel.

#### Future validation-reference migration triggers

Migrate `CharacterBuildValidationIssue` to a structured `reference?: { kind: ... }`
when **any** of these become true:

- A valid issue needs more than one target.
- A fourth target type is introduced.
- Consumers begin branching repeatedly on the optional target fields.
- Wire-version compatibility work is already required.

#### Draft contract promotion criteria

Reassess promoting draft scope or envelope contracts only when **any** of these
become true:

- Draft data crosses an application or API boundary.
- Server persistence is introduced.
- More than one implementation must read or migrate the draft format.

#### Chrome variant ownership watchlist

`CHARACTER_BUILDER_CHROME_VARIANTS` ownership is unresolved. Leave in place until
a concrete consumer establishes the correct owner (`rpg/character-builder/`,
dashboard builder UI, shared UI, or acquisition presentation mapping). Reassess
only when:

- A non-runtime package imports the variant IDs.
- Dashboard and another application must share the same variants.
- Acquisition contracts begin exposing presentation mode.
- The resolver no longer belongs naturally beside runtime context.

#### Ongoing layer admission rules

Do not bulk-migrate runtime exports. Move a type only when it passes the
migration test **and** has a named external consumer. Do not create placeholder
contract modules or compatibility aliases for hypothetical migrations.

Legacy runtime shapes (for example `characterBuildScopeSchema` and builder mode
enums) are not eventual contract-layer candidates — prefer
`CharacterBuildAcquisition` for new cross-feature flows.

## ESLint enforcement

Layer boundaries are enforced in [`eslint.config.js`](../eslint.config.js) via
`eslint-plugin-boundaries` (`boundaries/dependencies`, `default: 'disallow'`).

- **Production code** under `src/**/*.{ts,tsx}` is checked.
- **Co-located tests** (`*.test.ts`, `*.test.tsx`) are excluded — they may
  import the module under test freely.
- Violations fail `pnpm lint --filter @rpg/contracts` with a message pointing
  here.

## Subpath exports

Prefer the root import for most app code. Use explicit subpaths when the import
path should document a layer boundary:

| Import path                            | Resolves to                          | Typical use                                                |
| -------------------------------------- | ------------------------------------ | ---------------------------------------------------------- |
| `@rpg/contracts`                       | `src/index.ts`                       | Default — runtime, campaign, content, vocab, shared        |
| `@rpg/contracts/shared`                | `src/shared/index.ts`                | Auth, user, roles, routes, errors                          |
| `@rpg/contracts/vocab`                 | `src/rpg/vocab/index.ts`             | Label/format helpers, vocabulary sets                      |
| `@rpg/contracts/primitives`            | `src/rpg/primitives/index.ts`        | Dice, levels, money, units, ruleset id                     |
| `@rpg/contracts/content`               | `src/rpg/content/index.ts`           | Content schemas and DTOs                                   |
| `@rpg/contracts/runtime`               | `src/rpg/runtime/index.ts`           | Character sheet runtime contracts                          |
| `@rpg/contracts/rpg/character-builder` | `src/rpg/character-builder/index.ts` | Builder wire contracts (step ids, validation, acquisition) |
| `@rpg/contracts/rpg/campaign`          | `src/rpg/campaign/index.ts`          | Campaign + ruleset patches                                 |
| `@rpg/contracts/public`                | `src/public/index.ts`                | Public app only (scaffold)                                 |
| `@rpg/contracts/dev-bench`             | `src/dev-bench/index.ts`             | Dev Bench tickets, epics, inputs                           |
| `@rpg/contracts/name-generator`        | `src/name-generator/index.ts`        | Naming conventions and collections                         |
| `@rpg/contracts/character-narrative`   | `src/character-narrative/index.ts`   | Narrative generation context, fragments, and results       |

Legacy `./vocab`, `./content`, and `./primitives` export paths remain as
backward-compat aliases pointing at `rpg/*`. Prefer `./shared`, `./rpg/*`, and
explicit subpaths in new code.

Examples:

```ts
// Root barrel (runtime, campaign, content, …)
import { speciesSchema, characterSchema } from '@rpg/contracts'

// Character-builder wire contracts (not on root barrel)
import {
  characterBuilderStepIdSchema,
  type CharacterBuilderStepId,
} from '@rpg/contracts/rpg/character-builder'

// Layer subpaths (optional — same symbols, explicit boundary)
import { getSenseLabel } from '@rpg/contracts/vocab'
import { speciesSchema } from '@rpg/contracts/content'
import { characterSchema } from '@rpg/contracts/runtime'
import { loginInputSchema } from '@rpg/contracts/shared'
import { campaignSchema } from '@rpg/contracts/rpg/campaign'
```

Subpath exports are defined in [`package.json`](../package.json) `exports`.

## Reference vocabulary (`GameTermEntry` / `VocabularyTerm`)

Closed game-term maps live in `rpg/vocab/`. Shared shapes in `rpg/vocab/types.ts`:

```ts
/** A value within a taxonomy. */
export type GameTermEntry = { label; description; compactLabel?; collectionLabel?; sentence? }

/** The taxonomy concept (`*_TERM`) — same shape today; distinct for APIs and future metadata. */
export type VocabularyTerm = GameTermEntry
```

Every closed vocab module defines **two layers**:

1. **`*_TERM`** — the taxonomy concept (`satisfies VocabularyTerm`).
2. **`*_ENTRIES`** — per-value entries (`satisfies Record<string, GameTermEntry>`).

Location connection kind entries may add optional `forwardLabel` / `inverseLabel` on top of
`GameTermEntry` for direction-aware existing-edge display without changing the base shape.

```ts
export const MAGIC_ITEM_RARITY_TERM = {
  label: 'Magic Item Rarity',
  description: '…',
  sentence: { singular: 'magic item rarity', plural: 'magic item rarities' },
} as const satisfies VocabularyTerm

export const MAGIC_ITEM_RARITY_ENTRIES = { common: { … }, … }
```

**Concept-only terms** (no `*_ENTRIES`, not in the option-set registry) export `*_TERM` alone — e.g. [`hit-points.ts`](../src/rpg/vocab/mechanics/hit-points.ts) for generated effect prose.

**Configurable option sets** map set ids to taxonomy terms via
[`vocabulary-option-set-terms.ts`](../src/rpg/vocab/vocabulary-option-set-terms.ts)
(`VOCABULARY_OPTION_SET_TERMS`, `getVocabularyOptionSetTerm`). Not every `*_TERM`
belongs in that registry.

**Grammar helpers** (contracts — not surface-specific):

- `vocabularyTermLabel(term, { number, casing })` — title or sentence forms from curated fields
- `vocabularyTermFieldCopy(term, { multiple? })` — default form `{ label, placeholder }`
- `getTermCompactLabel(entry)` — short identity; `getTermCollectionLabel(entry)` — set/category copy (sentence case)

Call sites must not build a sentence by lowercasing a title or appending `s` to a label.
Use `getTermSentenceForm` or `vocabularyTermLabel` with `casing: 'sentence'`.
`vocab-copy-drift.test.ts` ratchets the remaining production call sites. A shared word
such as “schools” is not a hit: a copy prop is flagged only when its entire value equals
a mechanical derivative that is not already the curated sentence form.

Do not use `compactLabel` for collection phrases. Dashboard hub/overview surfaces may
title-case collection semantics for navigation; that presentation layer stays in apps,
not in `collectionLabel`.

**Relationship descriptions** (`GameTermEntry.description` on connection kinds and similar
cross-content edges) must be **perspective- and context-neutral**. They appear in kind
pickers before either endpoint is selected (organization-forward add drawers, inverse
change-kind flows, etc.). Avoid deictic phrasing such as “this location”, “here”, or
“this organization” in canonical vocab; surface-specific instructional copy in apps may
use those forms once an endpoint is fixed (see dashboard relationship copy modules).

**Directional edge display** on location connection kinds uses optional `forwardLabel` and
`inverseLabel` on the vocab entry. Canonical `label` remains direction-free for pickers
and read-only kind fields. Existing-edge eyebrows resolve via
`getOrganizationLocationConnectionDisplayLabel(kind, direction)` and
`getCharacterLocationConnectionDisplayLabel(kind, direction)` where `forward` follows
subject-owned edge ownership and `inverse` follows the location-projected endpoint.
Omitting an override is intentional — absence is a semantic decision, not missing config.

Pattern: `*_TERM` + `*_ENTRIES` map → derived id tuple → `z.enum` schema →
`get*Entry` / `get*Label` helpers. Open vocabulary sets define a `*_TERM` plus
`vocabularyOptionIdSchema` and catalog seeds; see
[docs/vocabulary.md](../../../docs/vocabulary.md).

**SSOT ownership** (entries-first vs policy subsets vs dashboard acquisition):
[vocab-ssot.md](vocab-ssot.md). Derive closed id tuples with `keysFromEntries` in
[`enum-schema.ts`](../src/rpg/vocab/enum-schema.ts).

**NPC roles** ([`npc-template.ts`](../src/rpg/vocab/npc/npc-template.ts)) follow the same
two-layer pattern (`NPC_TEMPLATE_TERM` + `NPC_TEMPLATE_ENTRIES`) with an extended entry:
class, skill, tool, and language preferences, an equipment bias
(`additionalPreferences` plus a classless `defaultLoadout`), an ability order, and a
level-0 role layer (wealth tier, training, role-choice counts). Recommendations bias
automatic selection and never grant capabilities. Role equipment defaults are editable
starting state, not grants. Resolution prepends default-loadout slugs to
`additionalPreferences`. `draft.equipment.grants` materializes selected starting equipment
and is not an immutable grant. Only explicit grant sources create immutable Granted
Equipment. The level-0 layer grants training and role choices only for a classless NPC
whose draft stores `npcTemplateId`. Catalog detail →
[`npc-templates.md`](character-builder/npc-templates.md).

Preset membership-title refs carry contextual
`{ templateId, level?, classPreferenceOverrideSlugs?, skillPreferenceSlugs?, toolPreferenceSlugs?, equipmentPreferenceSlugs? }`
recommendations that snapshot into organization-owned titles at create. A title class
override replaces the template class list. Title skill and tool preferences are prepended
and do not add slots. See
[`organization/membership-titles.ts`](../src/rpg/content/organization/membership-titles.ts)
and `resolveOrganizationNpcClassRecommendationIds` in
[`organization-member-class-recommendations.ts`](../src/rpg/runtime/character/organization-member-class-recommendations.ts).

### Catalog content-type terms (`CONTENT_TYPE_TERMS`)

Catalog collection chrome uses a separate registry in
[`content-type-terms.ts`](../src/rpg/primitives/content/content-type-terms.ts), keyed
by `ContentTypeKey`. Each entry is a `VocabularyTerm` with `label`,
`description`, and `sentence` forms. Exported aliases use the `*_CONTENT_TYPE_TERM`
qualifier (e.g. `SPECIES_CONTENT_TYPE_TERM`) — not generic `SPECIES_TERM`, which
would collide with field taxonomy. Exact singular labels, collection labels, and
sentence forms are ratcheted by
[`content-type-copy-drift.test.ts`](../src/rpg/content/lib/content-type-copy-drift.test.ts);
policy is in
[content-types.md](../../../docs/content-types.md#catalog-content-type-terms-content_type_terms).

`compactLabel` on content-type terms is reserved for semantically distinct
abbreviations. Most types rely on `label` + `sentence.plural` + dashboard
`getContentTypeCollectionLabel`. Proficiency-domain compact labels (e.g.
`Skills`) live on `PROFICIENCY_DOMAIN_ENTRIES`, not on catalog content types.

Shared grammar between registries (e.g. `SKILL_PROFICIENCY_SENTENCE`) is extracted
to a small constant consumed by both — never cross-reference one registry from
another's shape definition.

Entity-specific fields stay on the content schema in `rpg/content/`, not in vocab maps.

Spell catalog content lives under `rpg/content/spell/` (`body.ts`, `levels.ts`,
`effects/`, `resolution/`); `rpg/content/spell/index.ts` is the barrel re-export.
Monster spell-casting economy (`casting-economy.ts`) lives under
`rpg/content/monster/spellcasting/` (re-exported from the spell barrel).
Class spellcasting (`rpg/content/classes/spellcasting/`) holds the class
`spellcasting` block schema and SRD slot tables (`slots.ts`).

### Monster catalog layout (`rpg/content/monster/`)

[`rpg/content/monster/index.ts`](../src/rpg/content/monster/index.ts) is the **barrel**
for the monster content type. Implementation lives under `monster/` by facet; Vitest
artifacts sit in nested `__tests__/` (no colocated `*.test.ts` beside production
modules — see [verification-artifacts.md](../../../docs/verification-artifacts.md)).

```text
monster/
  body.ts                    # body Zod, DTOs, draft/publish/stored/update schemas
  traits.ts                  # trait unions, draft classification
  stat-block.ts              # armor class + hit points fragments
  sections/                  # action section tuples vs body accessors, eligibility
  forms/                     # defined forms, plan, availability
  lair/                      # lair schema + refinements + XP messages
  catalog/                   # classification, armor ownership, catalog issues
  spellcasting/              # spell-casting source resolution, primary profile row rules
  body-refinements/          # refineMonsterBody / draft orchestration + publish slices
  action/
    index.ts                 # public action barrel (export list stable across moves)
    presets/                 # mechanical preset config + family registrations (add menu)
    section-tuples.ts        # per-section kind tuples (derive MONSTER_SECTION_KINDS)
    section-placement.ts
    schemas/                 # per-kind Zod, portable kinds, attack-roll vocabulary
    refinements/             # per-row shape, save, spell, identity publish rules
    authoring/               # acquisition copy, repeatability, occurrence messages
    references/              # ID graph utilities + reference publish refinements
    multiattack/             # multiattack schemas, eligibility, replacement budget
    __tests__/               # section-tuples and cross-facet action tests
  __tests__/
    fixtures/test-fixtures.ts  # cross-package publish/draft harness (package export)
```

**Dependency edges (monster contracts):** `spellcasting` may import `action/authoring` for
duplicate primary-profile messages only — not `action/refinements`. `action/schemas` does
not import `action/authoring`. Body-refinements import facet modules directly, never through
the public `monster/index.ts` barrel. Action architecture detail →
[action-architecture.md](action-architecture.md).

The neutral effect envelope is `rpg/content/lib/resolution/envelope/`
(`effectResolutionSchema` in `envelope/schema.ts`). Vertical helpers live under
`outcomes/`, `selection/`, `requirements/`, `envelope-save/`, and `facing/` within
`lib/resolution/`. Closed sets are `rpg/vocab/resolution/`. Spell
resolution (`rpg/content/spell/resolution/`) composes that envelope and adds
spell attack methods, projectiles, and progression. Formatters return semantic
preview strings. Like `effects`, spell `resolution` is on the read model but
omitted from `spellPersistedBodySchema` until API persistence lands. Layers:
[action-architecture.md](action-architecture.md).

Effect resolution documentation (shared framework + spell adapter):
[docs/effect-resolution/README.md](effect-resolution/README.md).

## Adding a schema

1. Pick the layer (table above).
2. Add a focused module with Zod schemas; derive types with `z.infer`.
3. Re-export from the layer's `index.ts` (root barrel picks it up automatically).
4. Add a `*.test.ts` for validation behavior (nested `__tests__/` by default —
   [verification-artifacts.md](../../../docs/verification-artifacts.md)).

For catalog content types, follow [docs/content-types.md](../../../docs/content-types.md).
