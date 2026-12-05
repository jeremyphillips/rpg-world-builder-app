# Effect resolution — spells

Spell-specific adapter for the shared framework in [base.md](./base.md).

## Envelope location

Optional `resolution` on [`spellBodySchema`](../../src/rpg/content/spell/body.ts)
is [`spellResolutionSchema`](../../src/rpg/content/spell/resolution/schema.ts):

- Shared fields from [`effectResolutionSchema`](../../src/rpg/content/lib/resolution/envelope/schema.ts):
  `selectionMode`, optional `target`, optional `origin`, optional `areaOfEffect`,
  `method`, `effects[]`, `outcomes[]`
- Spell-only: `method.kind: 'attack'` with `attackType`, optional `applicationPattern`,
  optional `progression`

The neutral method union is `saving-throw` | `automatic`. Spell attacks are added
only on the spell schema.

## Progression scope (initial pass)

Optional `resolution.progression` models **resolution-local scaling only** —
effect roll values, `applicationPattern` projectile count, and `target.count`.
It is not the permanent home for all spell progression (range, duration, area,
and spell-body metadata may move to a spell-level container later).

Subject/property references, resolver semantics (threshold totals vs linear
cumulative increments), and formatters live in
[`progression/`](../../src/rpg/content/spell/resolution/progression/).

**Display authority:** when `resolution.progression` is present, structured
progression summaries replace `cantripScaling` / `higherLevelSlotEffect` prose on
detail surfaces. Prose may remain in storage without automated equivalence checks.

Progression seeds: [`spell-seed-progression.ts`](../../../../catalog/src/spells/spell-seed-progression.ts);
apply via [`apply-spell-seed-progression.mjs`](../../../../catalog/scripts/apply-spell-seed-progression.mjs).

## Spell range vs resolution proximity

| Field                         | Role                                             |
| ----------------------------- | ------------------------------------------------ |
| Spell `range`                 | Descriptive metadata for spell cards and filters |
| `resolution.target.proximity` | Mechanical proximity for **targets** mode        |
| `resolution.origin`           | Mechanical distance for **point** mode           |

Preview and execution read resolution fields only — never infer selection from
spell `range`.

## Area of effect ownership

| Layer                     | Role                                                          |
| ------------------------- | ------------------------------------------------------------- |
| Spell `areaOfEffect`      | Descriptive metadata when resolution is absent                |
| `resolution.areaOfEffect` | **Authoritative** for resolution preview and future execution |

Rules:

- Formatters read **only** `resolution.areaOfEffect`.
- Seed scripts may copy spell-level geometry into resolution during migration.
- No ongoing sync requirement after migration.
- Non-blocking warning when both exist and differ:
  [`getSpellResolutionAreaMismatchWarning`](../../src/rpg/content/spell/resolution/spell-resolution-warnings.ts).

## Selection input

`selectionMode` is required. Target proximity is `touch`, `reach`, or `distance`.
A missing `selectionMode` or `proximity.kind: 'self'` fails validation. Fields that
do not belong to the selected mode (a target outside `targets`, an origin outside
`point`, an area outside `self` or `point`) are rejected.

## Fixtures

Canonical examples: [`fixtures.ts`](../../src/rpg/content/spell/resolution/fixtures.ts)
(`FALSE_LIFE_RESOLUTION`, `FIREBALL_RESOLUTION`, `BURNING_HANDS_RESOLUTION`, …).

## Seed migration

- Manifest: [`spell-seed-resolution.ts`](../../../../catalog/src/spells/spell-seed-resolution.ts)
- Derive script: [`derive-resolution-from-spell.ts`](../../../../catalog/src/spells/lib/derive-resolution-from-spell.ts)
- Apply script: [`apply-spell-seed-resolution.mjs`](../../../../catalog/src/spells/scripts/apply-spell-seed-resolution.mjs)
- Audit tests: [`spell-resolution-targeting-audit.test.ts`](../../../../catalog/src/spells/spell-resolution-targeting-audit.test.ts)

## Effect capability roadmap

Spells blocked on primary mechanics outside damage/healing/THP declare
`effect-schema-missing` with capability-linked manifest notes. Staged build priority
(stat modifiers → conditions → movement → action grants → detection/utility):
[effect-capability-roadmap.md](./effect-capability-roadmap.md).

## Partial targeting gaps

Resolved spells with incomplete targeting semantics declare gap codes on
`spell.modeling.gaps` in the catalog manifest (see
[`spell-modeling-manifest.ts`](../../../../catalog/src/spells/spell-modeling-manifest.ts)
and [`spell-modeling.md`](../../../../catalog/docs/spell-modeling.md)).

## Advantage, disadvantage, and circumstances (blocked)

Spell `resolution` effects today cover damage, healing, conditions (incomplete),
and attack/save methods — not `creatureRollAdjustmentSchema`-shaped modifiers.
When spell text grants advantage or disadvantage (or reacts to illumination or
sunlight), that semantics should reuse the same grant payload as creature traits
after spell resolution grows an emitter — not a parallel spell-only disadvantage
schema.

Until then, situational attack/save/check modifiers on spells stay prose or
`modeling` gap codes. Runtime evaluation waits on the shared roll consumer
documented under `creature-roll-adjustment-evaluation` in
[srd-mechanical-coverage.md](../srd-mechanical-coverage.md). Spell reference ids
remain [spell-reference-resolution.md](../spell-reference-resolution.md) only.

## Dashboard authoring

Mode visibility matrix, cleanup rules, and form round-trip:
[authoring.md](../../../../apps/dashboard/src/features/content/spells/resolution/docs/authoring.md).
