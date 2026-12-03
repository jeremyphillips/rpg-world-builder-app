---
name: Monster contracts layout
overview: "Authoritative Tier B reorganization of packages/contracts monster contracts: mechanical moves and bounded extractions only, production-first verification (__tests__), preserved public export surface and validation semantics. Supersedes executable checklists in monster_contracts_layout_d70c0569.plan.md while preserving its architectural intent where revalidated."
todos:
  - id: phase0-authority-baseline
    content: "Investigate d70c0569 completion drift; record pre-change baselines (tree, tests, exports, schemas, rg); lock consolidated relocation map"
    status: completed
  - id: phase1-action-facets
    content: "git mv action/ → schemas|refinements|authoring|references|multiattack; update action/index.ts; tsc; no facade split"
    status: completed
  - id: phase2-monster-facets
    content: "git mv sections, forms, lair, catalog, spellcasting production modules; update imports; tsc"
    status: completed
  - id: phase3-artifacts
    content: "Migrate all monster/*.test.ts into __tests__ at ownership boundaries; place harness under monster/__tests__/fixtures; eliminate hybrid"
    status: completed
  - id: phase4-reference-extract
    content: "Extract action/references/action-reference-refinements.ts from monster.ts; preserve invoke order and draft/publish branches"
    status: completed
  - id: phase5-facade-split
    content: "Split monster.ts → body, traits, stat-block, body-refinements/*; thin content/monster.ts re-exports only; cycle check"
    status: completed
  - id: phase6-docs-guards
    content: "structure.md layout subsection; doc links; dashboard path guards; fallow baselines without weakening"
    status: completed
  - id: phase7-verification-gate
    content: "Mandatory final gate — export surface, JSON schemas, vitest parity, affected typecheck/lint, rg, evidence log"
    status: pending
isProject: false
---

# Monster contracts directory layout (refined, authoritative)

## Plan authority model

| Document | Role |
| -------- | ---- |
| **This file** (`monster_contracts_layout_deed2ceb.plan.md`) | **Single authoritative** implementation map, acceptance criteria, verification gates, and target tree |
| [monster_contracts_layout_d70c0569.plan.md](monster_contracts_layout_d70c0569.plan.md) | Historical Tier B **intent** and ownership hypotheses — reconcile against live code; do not treat frontmatter `completed` as ground truth |
| [docs/directory-organization.md](../../docs/directory-organization.md) | Placement policy |
| [docs/verification-artifacts.md](../../docs/verification-artifacts.md) | `__tests__/` default; eliminate hybrid companions |
| [monsters_directory_reorg_0cddfbe5.plan.md](monsters_directory_reorg_0cddfbe5.plan.md) | Dashboard-only; update deep-path strings in guards/docs when paths change |

**Scope:** `packages/contracts/src/rpg/content/monster/**` and bounded refactor of [`packages/contracts/src/rpg/content/monster.ts`](../../packages/contracts/src/rpg/content/monster.ts). No schema shape changes, no message copy changes, no runtime behavior changes. Mechanical moves and **bounded** extractions only.

**Out of scope (document separately if needed):** splitting `schema-helpers.ts` by kind family; shared spell-row host across class/monster; folding `content/index.ts` deep exports into barrels.

---

## Phase 0 — Authority revalidation and reproducible baseline

### 0a — Why the prior plan shows complete but the tree does not

Investigate during implementation (record evidence in PR):

1. Slice log in d70c0569 cites commits `45efe825`, `98dc85e9` on workflow base `759851b9` — determine whether those commits are **ancestors of current `HEAD`**, on another branch, or were **reset/reverted**.
2. Compare `git log --oneline -- packages/contracts/src/rpg/content/monster` at `HEAD` vs cited SHAs.
3. Conclusion drives doc fix: reset d70c0569 frontmatter to `pending` **or** annotate “implemented on branch X, not merged” — do not leave silent mismatch.

**Acceptance:** Written finding in this plan’s slice log (append § Workflow evidence) before Phase 1 code.

### 0b — Pre-change baselines (required before any `git mv`)

Capture to `.tmp/monster-contracts-layout-baseline/` (commit optional, must exist on disk for comparison):

| Artifact | Command / method |
| -------- | ---------------- |
| Production + test file inventory | `find packages/contracts/src/rpg/content/monster -type f \| sort` |
| Test file count | `find … -name '*.test.ts' \| wc -l` |
| Colocated tests at monster root or `action/` (hybrid count) | `rg --files -g '*.test.ts' packages/contracts/src/rpg/content/monster` outside `__tests__` |
| Vitest contracts (full package) | `pnpm --filter @rpg/contracts exec vitest run --bail=0 2>&1 \| tee …/vitest-full.log` — record **failed file list + test names** |
| Vitest focused slice | Same as § Final verification gate |
| Export surface | `pnpm --filter @rpg/contracts exec vitest run src/export-surface.sync.test.ts src/export-surface.test.ts` — must pass **without** `EXPORT_SURFACE_WRITE=1` |
| Generated JSON schemas | Hash or diff `packages/contracts/schemas/` (or outputs from `pnpm --filter @rpg/contracts run generate:json-schemas`) if monster schema generation is wired |
| Stale paths | `rg` patterns in § Final verification |
| Pre-existing failure inventory | Tag each failure with file path; **new** failures must not be attributed to moves without isolated rerun |

### 0c — Ownership revalidation (implementation evidence)

Decisions below are **revalidated from module responsibilities**, not filenames, importer counts, or d70c0569 alone.

| Module | Owns (implementation) | Target | Rationale |
| ------ | ---------------------- | ------ | --------- |
| [`bonus-standard-actions.ts`](../../packages/contracts/src/rpg/content/monster/bonus-standard-actions.ts) | Closed ids, defaults, validation **messages** for leap/teleport/take-actions portable kinds | `action/schemas/bonus-standard-actions.ts` | Consumed by [`portable-kind-schemas.ts`](../../packages/contracts/src/rpg/content/monster/action/portable-kind-schemas.ts) and [`bonus-schema.ts`](../../packages/contracts/src/rpg/content/monster/action/bonus-schema.ts) for **Zod defaults**; runtime [`format-monster-bonus-action.ts`](../../packages/contracts/src/rpg/runtime/monster/format-monster-bonus-action.ts) consumes constants for **display**, not acquisition menus |
| [`attack-roll-kinds.ts`](../../packages/contracts/src/rpg/content/monster/action/attack-roll-kinds.ts) | Closed set + type guard for attack-roll kinds | `action/schemas/attack-roll-kinds.ts` | Defines kind **vocabulary** co-located with action row schemas; runtime classification import is a **consumer**, not an ownership override |
| [`spell-casting-source.ts`](../../packages/contracts/src/rpg/content/monster/spell-casting-source.ts) | `findSpellCastingSource`, profile index, section-agnostic **source resolution** | `spellcasting/spell-casting-source.ts` | No action-kind Zod; used by runtime/creature and [`spell-refinements.ts`](../../packages/contracts/src/rpg/content/monster/action/spell-refinements.ts) adapter |
| [`primary-spellcasting-profile.ts`](../../packages/contracts/src/rpg/content/monster/primary-spellcasting-profile.ts) | Publish rules for primary Spellcasting **row** | `spellcasting/primary-spellcasting-profile.ts` | Allowed dependency: `spellcasting → action/authoring` **only** for [`monster-action-occurrence-messages`](../../packages/contracts/src/rpg/content/monster/action/monster-action-occurrence-messages.ts) (duplicate profile message SSOT) — **not** `spellcasting → refinements` |
| [`action-references.ts`](../../packages/contracts/src/rpg/content/monster/action/action-references.ts) | ID graph utilities (strip, collect, plan inputs) | `action/references/action-references.ts` | No `superRefine` orchestration |
| Reference publish orchestration in [`monster.ts`](../../packages/contracts/src/rpg/content/monster.ts) (`refineMultiattackReferences` … `refineLegendaryActionReference`) | Cross-section reference **publish** validation, calls `refinePublishedMultiattack` | **Extract** → `action/references/action-reference-refinements.ts` | Owned by action reference policy; body orchestrator **calls** exported `refineMonsterActionReferences` |
| [`refinePublishedActionRows`](../../packages/contracts/src/rpg/content/monster.ts) | Per-row `refineMonsterActionShape` + reaction trigger | `body-refinements/published-action-rows.ts` | Body-level iteration over sections; delegates to `action/refinements` |
| [`test-fixtures.ts`](../../packages/contracts/src/rpg/content/monster/test-fixtures.ts) | Cross-suite publish/draft **harness** (uses `createMonsterInputSchema`) | `monster/__tests__/fixtures/test-fixtures.ts` | Artifact-only; **not** production; cross-package test imports documented in structure.md |

**Forbidden dependency edges** (unchanged from d70c0569): `spellcasting ↛ refinements`; `schemas ↛ authoring`; no new `references → authoring` cycles. Body-refinements may import `action/*`, `spellcasting`, `sections`, `forms`, `lair` — **never** import through public [`monster.ts`](../../packages/contracts/src/rpg/content/monster.ts) facade (import implementation modules directly).

---

## Complete target tree (production + verification)

Production-first listing. Every in-scope file has a destination; no hybrid `*.test.ts` beside production siblings.

```text
packages/contracts/src/rpg/content/
  monster.ts                          # thin re-export facade only (post Phase 5)
  monster/
    body.ts                             # body Zod, DTOs, stored/publish/draft/update schemas
    traits.ts                           # trait unions, classifyMonsterTraitDraftRow
    stat-block.ts                       # monsterArmorClassSchema, monsterHitPointsSchema
    sections/
      action-sections.ts
      action-section-access.ts
      action-section-eligibility.ts
      __tests__/
        action-section-access.test.ts
        action-section-eligibility.test.ts
    forms/
      forms.ts
      forms-plan.ts
      form-availability.ts
      __tests__/
        forms.test.ts
        form-availability-eligible.test.ts
    lair/
      lair-schema.ts
      lair-refinements.ts
      lair-experience-messages.ts
      __tests__/
        lair-refinements.test.ts
    catalog/
      monster-catalog-issues.ts
      monster-classification.ts
      monster-armor-ownership.ts
      __tests__/
        monster-catalog-issues.test.ts
        monster-classification.test.ts
        monster-armor-ownership.test.ts
    spellcasting/
      spell-casting-source.ts
      primary-spellcasting-profile.ts
      __tests__/
        spell-casting-source.test.ts
    body-refinements/
      refine-monster-body.ts              # refineMonsterBody orchestrator only
      refine-monster-draft-body.ts        # refineMonsterDraftBody + draft ids
      published-action-rows.ts
      weapon-entry-references.ts
      trait-spellcasting-sources.ts
      shape-shift-forms.ts
      legendary-action-pool.ts
      proficiencies.ts
      experience-points-override.ts
      legendary-resistance-traits.ts
      __tests__/
        body-refinements.test.ts
        trait-refinements.test.ts
        movement-alternative.test.ts
    traits/
      __tests__/
        draft-classification.test.ts
    __tests__/
      fixtures/
        test-fixtures.ts
    action/
      index.ts
      section-tuples.ts
      section-placement.ts
      schemas/
        actions-schema.ts
        bonus-schema.ts
        legendary-schema.ts
        reaction-schema.ts
        portable-kind-schemas.ts
        shared-fragments.ts
        schema-helpers.ts
        attack-roll-kinds.ts
        bonus-standard-actions.ts
        __tests__/
          action-schema.test.ts           # from monster-action-schema.test.ts
          legendary-actions.test.ts
      refinements/
        shape-refinements.ts
        save-refinements.ts
        spell-refinements.ts
        action-identity-refinements.ts
        __tests__/
          save-refinements.test.ts
          save-action-refinements.test.ts
          spell-entry-refinements.test.ts
      authoring/
        action-authoring.ts               # from monster-action-authoring.ts
        action-repeatability.ts
        action-occurrence-messages.ts
        custom-acquisition-copy.ts
        __tests__/
          action-authoring.test.ts
          action-authoring-usage-capability.test.ts
          action-repeatability.test.ts
          action-occurrence-messages.test.ts
      references/
        action-references.ts
        action-reference-refinements.ts     # extracted from monster.ts
        action-removal-plan.ts
        reference-messages.ts
        __tests__/
          references.test.ts
      multiattack/
        multiattack-schemas.ts
        multiattack-refinements.ts
        multiattack-eligibility.ts
        multiattack-replacement-budget.ts
        multiattack-replacement-choice-eligibility.ts
        multiattack-use-repetition.ts
        multiattack-validation-messages.ts
        __tests__/
          multiattack-eligibility.test.ts
          multiattack-replacement-budget.test.ts
          multiattack-replacement-choice-eligibility.test.ts
          multiattack-use-repetition.test.ts
          multiattack-refinements.test.ts
          multiattack-schemas.test.ts
          draft-publish.test.ts
      __tests__/
        section-tuples.test.ts
```

**`traits/` production:** `traits.ts` lives at `monster/traits.ts` (sibling to `body.ts`); only `draft-classification.test.ts` nests under `traits/__tests__/` because it asserts that module exclusively.

**No** `schemas/index.ts`, `fixtures/index.ts`, or compatibility shims at obsolete paths.

---

## Consolidated relocation map (implementation)

Use `git mv` unless extraction (Phase 4–5) requires new files. Tests move in **Phase 3** to final `__tests__` paths (not an intermediate colocated state).

### `action/` production (Phase 1)

| From | To |
| ---- | -- |
| `action/actions-schema.ts` | `action/schemas/actions-schema.ts` |
| `action/bonus-schema.ts` | `action/schemas/bonus-schema.ts` |
| `action/legendary-schema.ts` | `action/schemas/legendary-schema.ts` |
| `action/reaction-schema.ts` | `action/schemas/reaction-schema.ts` |
| `action/portable-kind-schemas.ts` | `action/schemas/portable-kind-schemas.ts` |
| `action/shared-fragments.ts` | `action/schemas/shared-fragments.ts` |
| `action/schema-helpers.ts` | `action/schemas/schema-helpers.ts` |
| `action/attack-roll-kinds.ts` | `action/schemas/attack-roll-kinds.ts` |
| `monster/bonus-standard-actions.ts` | `action/schemas/bonus-standard-actions.ts` |
| `action/shape-refinements.ts` | `action/refinements/shape-refinements.ts` |
| `action/save-refinements.ts` | `action/refinements/save-refinements.ts` |
| `action/spell-refinements.ts` | `action/refinements/spell-refinements.ts` |
| `action/action-identity-refinements.ts` | `action/refinements/action-identity-refinements.ts` |
| `monster/monster-action-authoring.ts` | `action/authoring/action-authoring.ts` |
| `action/custom-acquisition-copy.ts` | `action/authoring/custom-acquisition-copy.ts` |
| `action/monster-action-repeatability.ts` | `action/authoring/action-repeatability.ts` |
| `action/monster-action-occurrence-messages.ts` | `action/authoring/action-occurrence-messages.ts` |
| `action/action-references.ts` | `action/references/action-references.ts` |
| `action/action-removal-plan.ts` | `action/references/action-removal-plan.ts` |
| `action/reference-messages.ts` | `action/references/reference-messages.ts` |
| `action/multiattack-*.ts` (all implementation) | `action/multiattack/` (same basename) |

**Stays at `action/` root:** `index.ts`, `section-tuples.ts`, `section-placement.ts`.

### Monster facet production (Phase 2)

| From | To |
| ---- | -- |
| `action-sections.ts` | `sections/action-sections.ts` |
| `action-section-access.ts` | `sections/action-section-access.ts` |
| `action-section-eligibility.ts` | `sections/action-section-eligibility.ts` |
| `forms.ts` | `forms/forms.ts` |
| `forms-plan.ts` | `forms/forms-plan.ts` |
| `form-availability.ts` | `forms/form-availability.ts` |
| `lair-schema.ts` | `lair/lair-schema.ts` |
| `lair-refinements.ts` | `lair/lair-refinements.ts` |
| `lair-experience-messages.ts` | `lair/lair-experience-messages.ts` |
| `monster-catalog-issues.ts` | `catalog/monster-catalog-issues.ts` |
| `monster-classification.ts` | `catalog/monster-classification.ts` |
| `monster-armor-ownership.ts` | `catalog/monster-armor-ownership.ts` |
| `spell-casting-source.ts` | `spellcasting/spell-casting-source.ts` |
| `primary-spellcasting-profile.ts` | `spellcasting/primary-spellcasting-profile.ts` |

### Verification artifacts (Phase 3)

| From | To |
| ---- | -- |
| `test-fixtures.ts` | `__tests__/fixtures/test-fixtures.ts` |
| All other `*.test.ts` under `monster/` and `monster/action/` | Matching `__tests__/` path per target tree (rename per mapping table above) |

Update **all** importers (`runtime/monster`, `content/lib`, `naming`, etc.) to harness path `…/monster/__tests__/fixtures/test-fixtures`.

### Extractions (Phase 4–5) — not `git mv`

See § Facade and refinement extraction.

---

## Facade and refinement extraction (Phase 4–5)

### Inventory: [`monster.ts`](../../packages/contracts/src/rpg/content/monster.ts) responsibilities

| Concern | Current symbols / functions | Target module |
| ------- | --------------------------- | ------------- |
| Stat-block fragments | `monsterArmorClassSchema`, `monsterHitPointsSchema` | [`monster/stat-block.ts`](../../packages/contracts/src/rpg/content/monster/stat-block.ts) |
| Trait schema + draft classification | `monsterTraitSchema`, `monsterTraitDraftSchema`, union runner, `classifyMonsterTraitDraftRow` | [`monster/traits.ts`](../../packages/contracts/src/rpg/content/monster/traits.ts) |
| Body schema + DTOs | `monsterBodyFields`, `monsterBodySchema`, draft/publish/stored/update/patch schemas, `Monster` type | [`monster/body.ts`](../../packages/contracts/src/rpg/content/monster/body.ts) |
| Reference publish graph | `refineMultiattackReferences`, `refineOneActionReference`, parry/reaction/legendary helpers, `refineReferencedIdList` (if reference-only) | [`action/references/action-reference-refinements.ts`](../../packages/contracts/src/rpg/content/monster/action/references/action-reference-refinements.ts) — export `refineMonsterActionReferences` |
| Published row iteration | `refinePublishedActionRows`, `refinePublishedReactionTrigger` | `body-refinements/published-action-rows.ts` |
| Weapon binding | `refineWeaponEntryReferences` | `body-refinements/weapon-entry-references.ts` |
| Trait spell DC sources | `refineTraitSpellcastingSources`, `traitSpellcastingDcSourcePaths` | `body-refinements/trait-spellcasting-sources.ts` |
| Forms / shape-shift gate | `refineShapeShiftForms` | `body-refinements/shape-shift-forms.ts` |
| Legendary pool | `refineLegendaryActionPool` (+ helpers) | `body-refinements/legendary-action-pool.ts` |
| Proficiencies | `refineMonsterProficiencies`, `refineUniqueTraitPresets`, `refineUniqueIds` (shared) | `body-refinements/proficiencies.ts` (+ small `ids.ts` only if shared by draft + publish) |
| XP override | `refineExperiencePointsOverride` | `body-refinements/experience-points-override.ts` |
| Legendary resistance trait uses | `refineMonsterLegendaryResistanceTraits` | `body-refinements/legendary-resistance-traits.ts` |
| Orchestration | `refineMonsterBody`, `refineMonsterDraftBody`, `refineMonsterDraftIds`, `collectActionIds`, `draftActionSections` | `body-refinements/refine-monster-body.ts`, `refine-monster-draft-body.ts` |
| Re-exports | Section, action, lair, catalog, forms, spellcasting symbols currently re-exported from facade | Stay on [`monster.ts`](../../packages/contracts/src/rpg/content/monster.ts) via `export { … } from './monster/…'` — **no implementation** left in facade |

**Conditional decisions (resolved before Phase 5 coding):**

- **`collectActionIds`:** stays in `body-refinements/` (used by publish + draft id uniqueness only).
- **`refineReferencedIdList`:** moves with reference refinements if only used by reference graph; otherwise split with clear owner.
- **`monster.ts` imports:** implementation modules import each other **directly**; `body.ts` imports `stat-block.ts` and registers refinements via `body-refinements` — **no** `body-refinements → monster.ts` edge.

### `refineMonsterBody` invocation order (must preserve)

Publish path order today ([`monster.ts` L1062–1118](../../packages/contracts/src/rpg/content/monster.ts)):

1. Equipment entry id uniqueness  
2. Trait id uniqueness + `refineUniqueTraitPresets`  
3. Action id uniqueness (`collectActionIds`)  
4. `refinePublishedActionRows` (shape + reaction trigger)  
5. `refineMonsterSpellEntries` (published)  
6. `refineTraitSpellcastingSources`  
7. `refineWeaponEntryReferences` (`requirePresent: true`)  
8. `collectRepeatabilityViolations` loop  
9. **Reference graph** (`refineMultiattackReferences` → extracted API)  
10. `refineLegendaryActionPool`  
11. Creature defenses / senses / telepathy  
12. `refineMonsterProficiencies`  
13. Forms identity + availability + shape-shift gate  
14. XP override  
15. `refineMonsterLair`  
16. Legendary resistance trait uses  
17. `refineMovementAlternativeOverlap`  

Draft path ([`refineMonsterDraftBody` L1188–1203](../../packages/contracts/src/rpg/content/monster.ts)) preserves its **distinct** subset (no published-only steps). Extraction PR must include a **order assertion test** or snapshot of called refinements if existing coverage is insufficient.

**Entrypoint contract:** `export function refineMonsterActionReferences(body, ctx, prefix, options: { published: boolean })` replaces inline `refineMultiattackReferences` call sites; issue **paths** and messages unchanged (verified via existing reference + multiattack tests).

### Thin facade rule

After Phase 5, [`monster.ts`](../../packages/contracts/src/rpg/content/monster.ts) contains **only**:

- `export { … }` / `export type { … }` from `monster/body`, `monster/traits`, `monster/stat-block`, `body-refinements`, `monster/*` facets, `monster/action`, and facet modules previously re-exported  
- **Zero** `function`/`const` schema implementations  
- **Zero** imports from `@rpg/contracts` package self-paths  

[`content/index.ts`](../../packages/contracts/src/rpg/content/index.ts) deep exports updated to new paths; **symbol set unchanged**.

---

## Implementation phases (reviewable slices)

Each phase ends with `pnpm --filter @rpg/contracts exec tsc --noEmit` unless noted.

| Phase | Deliverable | Intentionally excludes |
| ----- | ----------- | ---------------------- |
| **0** | Baseline artifacts + ownership lock | Code moves |
| **1** | `action/` facet production tree | Facade split, tests |
| **2** | Monster facet production tree | Tests, extractions |
| **3** | All `__tests__/` + harness path; **0** hybrid tests under `monster/` | Facade split |
| **4** | `action-reference-refinements.ts` + body wiring; order preserved | Facade module split |
| **5** | `body.ts`, `traits.ts`, `stat-block.ts`, `body-refinements/*`, thin `monster.ts` | Docs |
| **6** | Docs + guards + fallow path updates | — |
| **7** | Final verification gate + evidence log | Marking todos complete without evidence |

Recommended commits: one per phase (user may combine 1+2 if preferred).

---

## Architectural invariants

- **Public export surface:** [`export-surface.snapshot.json`](../../packages/contracts/src/export-surface.snapshot.json) must pass **unchanged**. Accidental diffs are **bugs** — fix re-exports/imports; **do not** run `EXPORT_SURFACE_WRITE=1` to accept drift.
- **JSON Schema generation:** Run `generate:json-schemas` after Phase 5; diff monster-related outputs — expect **no** semantic diff (moves only).
- **Validation semantics:** Issue messages, paths, and ordering verified by Vitest — not assumed from “no schema edits.”
- **Barrels:** [`action/index.ts`](../../packages/contracts/src/rpg/content/monster/action/index.ts) export **list** unchanged; only relative paths inside.
- **Dependency direction:** After Phase 5, run package cycle check (e.g. `pnpm --filter @rpg/contracts exec madge --circular src/rpg/content/monster` if available) or rely on tsc + documented forbidden edges.
- **Guards:** [`monster-acquisition-eslint-guard.test.ts`](../../apps/dashboard/src/test/monster-acquisition-eslint-guard.test.ts), [`validation-message-catalog-ids.test.ts`](../../packages/contracts/src/validation/validation-message-catalog-ids.test.ts), form-slot / content-factory baselines — update paths; **do not** weaken patterns.

---

## Final verification gate (mandatory; not gated on commit/push)

Run after Phase 7 regardless of user checkpoint request. Record stdout + pass/fail in PR / plan slice log.

```text
# 1 — Types
pnpm --filter @rpg/contracts exec tsc -p tsconfig.json --noEmit

# 2 — Export surface (must pass, snapshot unchanged)
pnpm --filter @rpg/contracts exec vitest run --bail=0 \
  src/export-surface.test.ts src/export-surface.sync.test.ts

# 3 — Monster contract + runtime resolution slice
pnpm --filter @rpg/contracts exec vitest run --bail=0 \
  src/rpg/content/monster \
  src/rpg/content/naming \
  src/rpg/runtime/monster \
  src/rpg/content/lib/resolution/schema.test.ts \
  src/rpg/content/lib/saving-throw/schema.test.ts \
  src/validation/validation-message-catalog-ids.test.ts

# 4 — Test discovery parity
#    compare test file count + inventory to Phase 0 baseline (same count, all under __tests__)

# 5 — Stale paths
rg 'monster/(monster-action-authoring|bonus-standard-actions|spell-casting-source|test-fixtures)\.ts' \
  packages apps tools --glob '!*.plan.md' --glob '!dist/**'
rg 'content/monster/action/(actions-schema|shape-refinements|multiattack-schemas)\.ts' \
  packages apps tools --glob '!*.plan.md' --glob '!dist/**'

# 6 — JSON schemas (if monster in generate script)
pnpm --filter @rpg/contracts run generate:json-schemas
# diff committed artifacts vs baseline

# 7 — Affected downstream (repo policy)
pnpm typecheck:affected
pnpm lint:affected
pnpm --filter @rpg/dashboard exec vitest run --bail=0 \
  src/test/monster-acquisition-eslint-guard.test.ts
```

**Failure attribution:** Compare failures to Phase 0 log — **pre-existing** failures may remain only with explicit baseline evidence; **new** failures block completion.

**Acceptance criteria (all required):**

- [ ] Target tree matches § Complete target tree; no orphan production files at old paths  
- [ ] **0** hybrid `*.test.ts` beside production under `monster/` (excluding none)  
- [ ] `monster.ts` is re-export-only  
- [ ] `refineMonsterBody` / draft order preserved (tests green)  
- [ ] Export surface test green without snapshot write  
- [ ] JSON schema diff clean  
- [ ] Test file count parity with Phase 0  
- [ ] Stale-path `rg` clean  
- [ ] `structure.md` content-type layout subsection added  
- [ ] Evidence recorded in § Workflow evidence — **not** completion from file existence alone  

---

## Deeper issues (document only)

- `schema-helpers.ts` size / kind-family split  
- `primary-spellcasting-profile → authoring` message coupling — acceptable short-term  
- Spell package still uses some colocated `*.test.ts` — **do not** copy that pattern for monster; monster follows current `verification-artifacts.md`  

---

## Workflow evidence

### Phase 0 — `phase0-authority-baseline` (2026-12-03, dispatch `wf-monster-contracts-layout-20261203T184100Z-a1b2c3`)

**0a — d70c0569 completion drift**

- Historical plan `monster_contracts_layout_d70c0569.plan.md` is **not present** in the repo at `HEAD`; reconciliation uses cited workflow trees `45efe825`, `98dc85e9` from this plan’s §0a.
- `git cat-file -t` → both cited SHAs are **`tree` objects**, not commits — they are **not** ancestors of `HEAD` (`332d141be`).
- Working-tree `packages/contracts/src/rpg/content/monster/**` inventory **matches** pre-tree `87a2eb49` (76 paths); flat/hybrid layout, not the target facet tree.
- Trees `45efe825` / `98dc85e9` each list **90** paths under `monster/` (partial Tier B: `action/schemas|refinements|authoring|references|multiattack/`, `body-refinements/`, `sections/`, etc.; tests still colocated — not Phase 3 complete). `98dc85e9` is a small superset of `45efe825` (e.g. `bonus-standard-actions` → `action/schemas/`, `spellcasting/` facet, `fixtures/test-fixtures.ts`).
- **Operator conclusion:** prior “complete” status reflected **orchestration snapshot trees**, not merged commit history on `chore/directory-organiziations`. Reorg work must be redone from current `HEAD`; do not trust d70c0569 frontmatter as ground truth until that file is restored and reset.

**0b — baselines** (`.tmp/monster-contracts-layout-baseline/` — **gitignored**, disk only)

| Metric | Value |
| ------ | ----- |
| Files under `monster/` | 76 |
| `*.test.ts` | 31 |
| Hybrid tests (outside `__tests__/`) | 31 |
| Export surface vitest | **pass** (no `EXPORT_SURFACE_WRITE`) |
| Full `@rpg/contracts` vitest | 24 failing tests in 13 files (see `vitest-pre-existing-failures.txt`) |
| Monster verification slice | 13 failing tests in 6 files |
| Stale-path `rg` (§ Final gate #5) | Expected current-path hits: `package.json` → `test-fixtures.ts`; fallow baseline → `multiattack-schemas.ts` paths (pre-move layout) |

Pre-existing failure inventory recorded for Phase 7 attribution; layout moves must not add failures beyond this set without isolated rerun.

### Phase 1 — `phase1-action-facets` (2026-12-03, dispatch `wf-monster-contracts-layout-20261203T184500Z-b3c4d5`)

Production `monster/action/` modules moved into `schemas/`, `refinements/`, `authoring/`, `references/`, and `multiattack/` via `git mv`; `bonus-standard-actions.ts` and `monster-action-authoring.ts` relocated per consolidated map. `action/index.ts` export list unchanged (paths only). Colocated `*.test.ts` left in place (Phase 3). Verification: `pnpm --filter @rpg/contracts exec tsc -p tsconfig.json --noEmit` **pass**.

### Phase 2 — `phase2-monster-facets` (2026-12-03, dispatch `wf-monster-contracts-layout-20261203T185000Z-c4d5e6`)

Production modules relocated via `git mv` into `sections/`, `forms/`, `lair/`, `catalog/`, and `spellcasting/` per consolidated map. Importers updated across `@rpg/contracts` (`monster.ts`, `content/index.ts`, `action/*`, runtime, lib, spell); colocated test import paths adjusted for tsc (files not moved — Phase 3). `monster.ts` facade extractions untouched. Verification: `pnpm --filter @rpg/contracts exec tsc -p tsconfig.json --noEmit` **pass**.

### Phase 4 — `phase4-reference-extract` (2026-12-03, dispatch `wf-monster-contracts-layout-20261203T190000Z-e6f7a8`)

Reference publish graph (`refineReferencedIdList`, multiattack/parry/reaction/legendary reference helpers) extracted to `action/references/action-reference-refinements.ts` as `refineMonsterActionReferences`. `refineMonsterBody` / `refineMonsterDraftBody` call sites updated; invocation order unchanged. Verification: `tsc --noEmit` **pass**; vitest slice `references/__tests__` + `multiattack/__tests__/draft-publish.test.ts` — draft-publish **pass**; `references.test.ts` 3 failures match pre-extraction `HEAD` baseline.

## Workflow state

| Dispatch | Criterion | Attempt | Pre-tree | Commit (this slice) |
| -------- | --------- | ------- | -------- | ------------------- |
| `wf-monster-contracts-layout-20261203T184100Z-a1b2c3` | `phase0-authority-baseline` | 1/2 | `87a2eb49` (tree) | `5bd06d95f` (empty; baselines in gitignored `.tmp/`) |
| `wf-monster-contracts-layout-20261203T184500Z-b3c4d5` | `phase1-action-facets` | 1/2 | `87a2eb49` (tree) | `9883db653` |
| `wf-monster-contracts-layout-20261203T185000Z-c4d5e6` | `phase2-monster-facets` | 1/2 | `67805d46` (tree) | `a877afbbe` |
| `wf-monster-contracts-layout-20261203T190000Z-e6f7a8` | `phase4-reference-extract` | 1/2 | `ce8a62b34` (tree) | `14370703e` |

## Related initiative

Dashboard monsters reorg is independent; only synchronize documented import paths and SSOT links when this plan changes `packages/contracts` paths.