# Directory organization

Cross-cutting principles for how production code is grouped into directories.
Package and app layout membership tables stay in their specialized docs; this
document is the shared decision policy.

Agents and humans use this when placing or moving files. Crowded or ambiguous
trees that need a structured audit →
[directory-organization-audit](../.cursor/skills/directory-organization-audit/SKILL.md).
Verification companions (tests, stories, snapshots) →
[verification-artifacts.md](./verification-artifacts.md).

## Layout SSOTs (by area)

| Area                                       | Canonical layout                                                                        |
| ------------------------------------------ | --------------------------------------------------------------------------------------- |
| Dashboard features                         | [feature-structure.md](../apps/dashboard/docs/feature-structure.md)                     |
| Dashboard feature boundaries / conventions | [feature-conventions.md](../apps/dashboard/docs/feature-conventions.md)                 |
| Form lib layout                            | [form-lib-conventions.md](../apps/dashboard/docs/form-lib-conventions.md)               |
| `@rpg/contracts` layers                    | [packages/contracts/docs/structure.md](../packages/contracts/docs/structure.md)         |
| `@rpg/ui` authoring                        | [packages/ui/README.md](../packages/ui/README.md)                                       |
| Catalog content-type wiring                | [content-types.md](./content-types.md)                                                  |
| Tests / stories / snapshots                | [verification-artifacts.md](./verification-artifacts.md)                                |
| Complex components / component subsystems  | **This document** — [§ Complex component organization](#complex-component-organization) |

## Core invariant

Organize around **stable ownership and responsibility**, not arbitrary
file-count thresholds or shared implementation mechanisms.

A developer should be able to predict where a new file belongs, where an
existing concern is implemented, and which layer owns it—without searching the
entire feature. Production listings should stay readable without interleaved
verification noise.

Evaluate **production organization** and **verification artifact organization**
independently.

## Decision model

For every proposed folder or move, ask:

1. Does this represent a **stable responsibility**?
2. Can a developer **predict** what belongs here?
3. Does it improve **ownership or discovery**?
4. Does established vocabulary **accurately name** this ownership (or should
   vocabulary evolve)?
5. Will **2–3 adjacent features** make this grouping more useful?
6. Does the move **preserve dependency direction**?
7. Is this **stronger** than leaving the directory as-is?
8. If this creates a new folder, is that folder itself a **useful navigation
   boundary** rather than merely a new bucket?

If several answers are **no**, investigate alternative boundaries. Retain the
existing structure only when it is the strongest defensible option.

Prefer the most coherent defensible target architecture. Minimize
**unnecessary** implementation churn **after** selecting that architecture. Do
not treat move-count or directory-count as the primary quality metric.

### File-count conventions — evidence, not rule

Treat repository conventions (e.g. “3+ related files → subfolder” in
[feature-structure.md](../apps/dashboard/docs/feature-structure.md)) as
**evidence**, not sufficient justification alone.

Require **both** stable responsibility **and** material discoverability or
ownership benefit. Do not mechanically produce folders because three files
share a suffix. Do not create production subdirectories solely to compensate
for verification artifact density.

## Ownership before placement

A filename, directory location, exported symbol name, documentation
description, or importer count is not sufficient evidence of ownership.
Establish what the module **implements** before choosing where it lives.

Distinguish: what the module **owns**, **implements**, **consumes**, who
**consumes** it, and which **architectural boundary** it belongs to.

Anti-assumptions:

- one consumer ≠ domain ownership
- technically generic ≠ correct shared home
- consumed-by-X ≠ owned-by-X
- shared mechanism ≠ same subsystem
- shared prefix ≠ merge candidate

## Move vs extract

| Action      | Meaning                               |
| ----------- | ------------------------------------- |
| **Move**    | Same owner, clearer placement         |
| **Extract** | Responsibility changes owner or layer |

### Ownership correction versus abstraction

Ownership correction does **not** require multiple consumers. A responsibility
may belong to an existing shared or neighboring owner even with one consumer.

Multiple consumers do **not** automatically justify extracting into a broader
shared layer. Apply stricter evidence to **new generic abstractions** than to
correcting placement of existing responsibilities. Defer speculative abstraction
when ownership is clear but reuse is not.

Prefer ownership corrections when semantics warrant them before or while
designing local trees. Sequence changes to avoid moving the same responsibility
twice.

## Depth and flatness

| Problem      | Symptom                                                      | Target                                        |
| ------------ | ------------------------------------------------------------ | --------------------------------------------- |
| **Too flat** | Difficult discovery; mixed responsibilities in one folder    | Shallow grouping around stable responsibility |
| **Too deep** | Single-child chains; folders holding one implementation file | Same — shallow, meaningful groups             |

Investigate meaningful subdivisions when navigation or ownership would improve,
including preventive subdivision of growing subsystems—still reject empty
buckets. Do not optimize for an empty root; genuinely cross-cutting seams may
remain at root only with a defensible ownership rationale.

### Crowding — review triggers

File count is a **review trigger**, never an automatic split rule. Re-evaluate
when any of:

- ~15+ direct **production** implementation files;
- several recognizable filename/prefix families;
- developers likely need search rather than browsing;
- responsibility described only with a broad umbrella term;
- a proposed reorg would dump many files into another flat directory;
- substantially different implementation forms interleaved at root (e.g. React
  presentation vs pure TS policy).

A single shared owner or lifecycle is **not** enough by itself to remain flat.
Remaining flat requires the same evidence burden as a reorganization: explain
why cohesion and naming beat another level of grouping.

### File cohesion — review triggers

File size is a review trigger, not evidence by itself. Re-evaluate when a file
owns multiple architectural concerns, exposes independently named families,
serves unrelated consumers on different portions, or when its name no longer
describes most of what it owns.

Dispositions: **keep cohesive**, **split locally** (same owner), or **extract**
(different owner/layer). Do not split solely for line count.

## Folder vocabulary

Use established repository vocabulary **where accurate**. Grep siblings and
parent shared folders before treating a name as established.

### Vocabulary evolution

Introduce new directory vocabulary when:

- a stable responsibility is not accurately represented by existing terminology;
- existing terminology is overloaded or misleading;
- a new subsystem establishes a meaningful ownership boundary;
- reusing an existing name would obscure its purpose.

Define clear membership and exclusion rules. Do not preserve inadequate
terminology solely for historical consistency.

Treat historical structures, docs, and naming conventions as **evidence**, not
unquestionable authority. Distinguish **mandatory architectural invariants**
from revisable conventions.

### Near-duplicate pairs to avoid

| Pair                                              | Risk                                                              |
| ------------------------------------------------- | ----------------------------------------------------------------- |
| `presentation/` / `view/` / `ui/` as folder names | Generic UI buckets — prefer feature/concern names                 |
| `helpers/` / `utils/` / `lib/`                    | Unclear ownership — prefer established `lib/` for feature helpers |

## Complex component organization

Reusable convention for crowded or multi-family UI under `apps/dashboard`
`components/` and `packages/ui`. Apply when stable **semantic ownership**,
composition, and **intended consumption**—not React tree shape or file count—justify
a stronger boundary than a flat folder.

**Adoptions:** `master-detail` proved the convention (filesystem, docs,
enforcement). **`character/components/builder`** is the second adoption — same
tiers and ESLint factory, builder-specific overlays only. Other trees adopt
per initiative; do not assume they are sealed.

Dashboard feature roots and barrels remain governed by
[feature-structure.md](../apps/dashboard/docs/feature-structure.md) and
[feature-conventions.md](../apps/dashboard/docs/feature-conventions.md).
`@rpg/ui` module layout also follows
[packages/ui/README.md](../packages/ui/README.md); the archetypes and consumption
tiers below apply to both apps when a cluster opts into the pattern.

### Archetypes

| Archetype               | Organization                                                                |
| ----------------------- | --------------------------------------------------------------------------- |
| **Leaf**                | Single production module + verification companions                          |
| **Component family**    | Owned directory: entrypoint module, styles/variants, support files          |
| **Complex component**   | Public entrypoint(s) + family-private `internal/` for implementation        |
| **Component subsystem** | Deliberate `index.ts`, semantic families/composites, three-tier consumption |

No identical anatomy is mandated across subsystems. No arbitrary complexity or
line-count threshold triggers adoption—use the [decision model](#decision-model)
and [crowding triggers](#crowding--review-triggers).

### Three consumption tiers (mandatory)

Every subsystem (and complex component with private modules) documents which tier
each module belongs to. The filesystem may omit tiers that have no modules; the
**semantics** still apply when private or cross-family sharing appears.

| Tier                   | Meaning                                          | Filesystem                                                            | External import                                                                                       |
| ---------------------- | ------------------------------------------------ | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Subsystem-public**   | Supported consumption surface                    | Re-exported from subsystem `index.ts`                                 | **Required** path for code outside the subsystem                                                      |
| **Subsystem-internal** | Shared inside the subsystem; not an external API | At a family root or subsystem root **without** export from `index.ts` | **Forbidden** for outsiders (enforce with ESLint when sealed); peer families use **relative** imports |
| **Family-private**     | Implementation for one family only               | `<family>/internal/**`                                                | **Forbidden** outside the owning family                                                               |

Do **not** invent an extra directory layer (for example `_shared/`) when a single
peer-shared module can live as **subsystem-internal** at a family root. Prefer one
file at the correct tier over a new bucket folder.

`internal/` marks a **consumption boundary**, not a dump for unrelated helpers.
Contextual filename simplification under `internal/` is allowed when ownership
stays clear.

Entrypoint modules should be visually distinct from support modules (naming and
placement). Prefer **production-first** listings per ownership boundary; nest
verification companions so production responsibilities stay obvious — see
[verification-artifacts.md](./verification-artifacts.md).

### Mandatory, optional, and enforced

| Convention                                                              | Status                                                                                              |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Subsystem `index.ts` for sealed clusters that opt in                    | **Mandatory** when adopting the component subsystem archetype                                       |
| Family `internal/` when private implementation modules exist            | **Mandatory**                                                                                       |
| Three-tier consumption semantics documented                             | **Mandatory** in docs; empty tiers may be absent on disk                                            |
| Contextual rename under `internal/`                                     | **Optional**                                                                                        |
| Nested component families under a subsystem                             | **Supported**; shallow nesting is enough unless ownership demands more                              |
| External consumers → subsystem barrel only                              | **Enforced** (dashboard `createSubsystemBoundaryGuards`; `@rpg/config` fragment future) when sealed |
| Cross-family import of another family’s `internal/**`                   | **Enforced**                                                                                        |
| Restricted-consumer named exports on the barrel (allowlisted importers) | **Enforced** where documented (e.g. `importNames`)                                                  |
| Domain neutrality for shared UI kits                                    | **Enforced** where documented for that subsystem                                                    |
| CSS `@import` of family-private styles                                  | **Documented** per subsystem; not always ESLint-visible                                             |

**Dashboard factory:** [`apps/dashboard/eslint/subsystem-boundaries.js`](../apps/dashboard/eslint/subsystem-boundaries.js)
exports `createSubsystemBoundaryGuards` plus reusable helpers
(`buildBarrelReexporterGuard`, `buildPreferredPublicAliasBarrelRestriction`,
`buildLibPrivateDeepImportPatterns`, `mergeRestrictedImportOptions`) for barrel
re-exporters and scoped overlays. Subsystem-specific wiring (`importNames`, domain
neutrality, campaign/content merged guards, lib domain↛UI) stays in
[`apps/dashboard/eslint.config.js`](../apps/dashboard/eslint.config.js). Vitest
`lintText` matrices per subsystem (`eslint-guard-harness.ts`) catch config drift.
Promotion to `@rpg/config` remains **future**.

**Master-detail:** full enforcement per rows above + MD-only overlays documented
in [`components/master-detail/README.md`](../apps/dashboard/src/features/content/components/master-detail/README.md).

**Character builder (second adoption):** `shell/`, `fields/`, `steps/` families;
public API only PageShell + Shell via `@/features/character`. Recorded
limitations — not policy forks:

| Topic                            | Builder behavior                                                                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Feature barrel vs builder barrel | Production outside `builder/` uses `@/features/character` for hosts; only `features/character/index.ts` may import the builder barrel |
| Story exception                  | `src/stories/card-recipes/**` may deep-import `steps/**` only (documented, non-growing)                                               |
| Verification nesting             | Hybrid tests/stories under most of `steps/**` remain **deferred**; import boundaries are enforced                                     |

Detail → [`components/builder/README.md`](../apps/dashboard/src/features/character/components/builder/README.md).

**Table-builder (third adoption):** `modal/`, `columns/`, `values/`, `preview/`
families; public API `TableBuilderModal` + `TableBuilderValuesPane` via subsystem
barrel (content UI) or `@/lib/table-builder/ui` (cross-feature). Recorded
limitations — not policy forks:

| Topic                    | Table-builder behavior                                                                                                                       |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Split bridges            | `@/lib/table-builder/ui` (subsystem barrel only) vs `@/lib/table-builder/domain` (content `lib/table-builder` public entry only)           |
| Read UI sibling          | `components/tables/` **not** folded into table-builder; `lib/tables/` owns shared presentation DTO                                         |
| Lib overlays             | Domain `*.lib.ts` may not import UI; outsiders use lib public entries; insiders must not import the component subsystem                     |
| Feature index / bridges  | `buildBarrelReexporterGuard` on `character/index.ts` and dashboard bridges — deep bans without disabling consumer guard on the whole file     |
| ValuesPane               | Host-owned validation/persistence when embedding ValuesPane — documented in subsystem README                                                   |

Detail → [`components/table-builder/README.md`](../apps/dashboard/src/features/content/components/table-builder/README.md).

Enforcement rolls out per initiative; until boundaries land for other trees,
treat the table as the contract and cite what is actually wired per subsystem
README.

### Proof-of-concept limitations (master-detail)

The convention above is **proven** on
[`components/master-detail`](../apps/dashboard/src/features/content/components/master-detail/)
with paired lib pipelines in
[`lib/master-detail`](../apps/dashboard/src/features/content/lib/master-detail/).
Application detail → that components README. Recorded gaps and deliberate
choices — not universal mandates for every future subsystem:

| Topic                            | PoC behavior                                                                                                                                                                                                                                                                                                                                                                                                                                     | Implication                                                                                                                                           |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Restricted barrel export**     | `NestedResourceMasterDetailEditor` is re-exported from subsystem `index.ts` but **not** a general public API — dashboard ESLint `importNames` allowlists `class-subclasses-tab` (plus subsystem index re-exports).                                                                                                                                                                                                                               | Prefer allowlisted named exports on one barrel over a second entry file unless lint cannot express the restriction.                                   |
| **Subsystem-internal placement** | `MasterDetailEditorShell` lives at `editor/master-detail-editor-shell.tsx` (family root), **not** in `index.ts` and **not** under `editor/internal/`. Peer family `nested-resource/` relative-imports it.                                                                                                                                                                                                                                        | Do not add `_shared/` or `editor/internal/` solely to hide one cross-family shell; tier semantics matter more than folder theatrics.                  |
| **Family-private CSS**           | List chrome ships through root `index.css` `@import` of `list/internal/*.css`.                                                                                                                                                                                                                                                                                                                                                                   | Document global style wiring; ESLint import rules do not see CSS graphs.                                                                              |
| **Primary host**                 | Detail body mounts [`StructuredPrimaryFieldsHostPanel`](../apps/dashboard/src/features/content/primary-fields-host/) (facing-parallel); domains pass **data-only** `spellPicker` config — no parent `ComponentType` injection.                                                                                                                                                                                                                   | Lifecycle-safe hosts stay outside domain-neutral MD modules; see [master-detail-detail-body.md](../apps/dashboard/docs/master-detail-detail-body.md). |
| **Types vs UI**                  | `MasterDetailListItem`, `MasterDetailEditorIdentity`, and detail-body field sections are owned in **lib**; acquisition menus use `AcquisitionMenuDescriptor` in **`lib/acquisition`**. List panel `MasterDetailAcquisition` is descriptor + host `onSelectItem`; **`adapt-master-detail-acquisition`** is the sole MD presentation adapter. Domain `classes` / `species` / `monsters` acquisition libs must not import `@rpg/ui` dropdown types. | Pipelines and DTOs remain authoritative in `lib/`; the barrel exports only supported UI entrypoints (+ restricted composite).                         |
| **Insider imports**              | Production modules inside the subsystem use **relative** paths; importing the subsystem barrel from inside the tree is **banned**.                                                                                                                                                                                                                                                                                                               | No automatic per-directory barrels; insiders never treat `index.ts` as a local convenience re-export.                                                 |
| **Verification**                 | Tests, stories, and snapshots nest under each **family** (`list/`, `editor/`, …) with subsystem-root companions only for cross-family contracts.                                                                                                                                                                                                                                                                                                 | Production-first scan per [verification-artifacts.md](./verification-artifacts.md); do not duplicate tier policy in the verification doc.             |
| **Scope**                        | Master–detail PoC is complete; character builder and table-builder adoptions are tracked in their subsystem READMEs (factory helpers shared; table-builder adds split bridges and lib overlays). Further crowded trees remain **follow-ups**.                                                                                                                                                                                                      | Adopting the archetype elsewhere is a separate initiative with its own enforcement rollout.                                                           |

### Deliberate barrels

- One subsystem `index.ts` defines the **supported surface**; call out restricted
  named exports in subsystem README or linked docs.
- **Insiders** import via **direct relative** paths — never the subsystem barrel
  (avoids cycles and false “public” usage).
- No convenience re-exports of private or subsystem-internal modules.
- No obsolete-path shims after a relocate.
- No automatic per-directory `index.ts` barrels; barrels are intentional for
  sealed subsystems or established feature boundaries only.

### Verification

Evaluate [verification-artifact](./verification-artifacts.md) placement per
**ownership boundary** (leaf, family, subsystem). Component-owned and
`internal/` applicability follows the tiers above — do not duplicate organization
policy in the verification doc.

## Related

- Architecture overview → [architecture.md](./architecture.md)
- SSOT prevention hub → [architecture-ssot.md](./architecture-ssot.md)
- Verification companions → [verification-artifacts.md](./verification-artifacts.md)
- Structured directory audits →
  [directory-organization-audit skill](../.cursor/skills/directory-organization-audit/SKILL.md)
