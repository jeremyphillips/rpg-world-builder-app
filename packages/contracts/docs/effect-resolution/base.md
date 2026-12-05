# Effect resolution — base framework

Content-type agnostic rules for structured effect resolution envelopes.

## Core invariant: anchor vs recipient

- **`selectionMode`** — what is fixed or chosen at cast time (the anchor).
- **`areaOfEffect`** — when present on the resolution, effects apply to **area
  occupants**, not to the anchor directly.

Recipient-aware copy must use **both** fields. Never infer recipients from
`selectionMode` alone.

| `selectionMode` | `areaOfEffect` | Effect recipient                 |
| --------------- | -------------- | -------------------------------- |
| `self`          | absent         | `self` (caster)                  |
| `self`          | present        | `area` (caster-origin occupants) |
| `point`         | present        | `area` (chosen-point occupants)  |
| `point`         | absent         | `generic`                        |
| `targets`       | absent         | `target`                         |
| `none`          | absent         | `generic`                        |

Implementation: [`deriveEffectRecipientFromResolution`](../../src/rpg/content/lib/resolution/envelope/effect-context.ts).

## Selection modes

| Mode      | Anchor meaning                                                      |
| --------- | ------------------------------------------------------------------- |
| `self`    | Caster is the fixed selection/origin — **not always the recipient** |
| `targets` | Caster selects creatures/objects (fixed cardinality)                |
| `point`   | Caster selects an origin point within range                         |
| `none`    | No selection step                                                   |

## Target cardinality

`target.count` + optional `target.countKind` (`exact` | `up-to`).

When `countKind` is omitted: `count === 1` → `exact`; otherwise → `up-to`.

Optional `target.requirements` narrows who may be chosen. The list is shared
with monster saves. See [monster-actions.md](./monster-actions.md). Spell
targeting and optional `occupantRequirements` (self/point + area) use the same
schema and formatter helpers.

**Target-kind applicability:** Each requirement row is checked against the
target’s `kind`. Creature-only rows (size, type, condition, willing, any-of,
and sight from the target’s perspective) fail validation when the target is
`object` or `creature-or-object`. `creature-or-object` requires a requirement to
be valid for **both** creatures and objects (for example actor sight and written
clauses). Area `occupantRequirements` and teleport passenger lists always use
effective kind `creature`. See
[`requirement-target-compatibility.ts`](../../src/rpg/content/lib/resolution/requirements/requirement-target-compatibility.ts).

## Validation (per mode)

| Mode      | Required | Forbidden                          |
| --------- | -------- | ---------------------------------- |
| `targets` | `target` | `origin`, `areaOfEffect`           |
| `point`   | `origin` | `target`                           |
| `self`    | —        | `target`, `origin`                 |
| `none`    | —        | `target`, `origin`, `areaOfEffect` |

`areaOfEffect` is allowed only for `self` and `point`.

Schema: [`effectResolutionSchema`](../../src/rpg/content/lib/resolution/envelope/schema.ts).
Spells compose it as [`spellResolutionSchema`](../../src/rpg/content/spell/resolution/schema.ts).

## Preview sections

| Mode      | Area | Headings                |
| --------- | ---- | ----------------------- |
| `targets` | —    | Target / Targets        |
| `self`    | no   | Recipient               |
| `self`    | yes  | Origin, Area, Affected  |
| `point`   | yes  | Origin, Area, Affected  |
| `none`    | —    | _(omit selection rows)_ |

Formatter: [`formatResolutionSelectionSections`](../../src/rpg/content/lib/resolution/preview/format-target.ts).

## Module index

Neutral envelope and closed sets:

| Module                                                                                                 | Responsibility                                                       |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| [`content/lib/resolution/envelope/schema.ts`](../../src/rpg/content/lib/resolution/envelope/schema.ts) | `effectResolutionSchema`, field shape, reference validation          |
| [`vocab/resolution/`](../../src/rpg/vocab/resolution/index.ts)                                         | Selection modes, targets, proximity, outcomes, amounts, method kinds |
| `content/lib/resolution/envelope/effect-context.ts`                                                    | Recipient derivation                                                 |
| `content/lib/resolution/requirements/effect-target-compatibility.ts`                                   | Creature-only effect rules                                           |
| `content/lib/resolution/selection/*.ts`                                                                | Authoring policy, mode cleanup, method compatibility                 |
| `content/lib/resolution/preview/format-target.ts`                                                      | Selection preview sections                                           |
| `content/lib/resolution/preview/format-summary.ts`                                                     | Neutral summary: selection, check, effects, outcomes                 |

Spell adapter (`content/spell/resolution/`):

| Module                                   | Responsibility                                                               |
| ---------------------------------------- | ---------------------------------------------------------------------------- |
| `schema.ts`                              | `spellResolutionSchema` = envelope + attack method, projectiles, progression |
| `vocab.ts`                               | Spell attack types and projectile pattern                                    |
| `format-method.ts` / `format-summary.ts` | Attack check line, plus projectiles and progression sections                 |

`selectionMode` is required. `proximity.kind: 'self'` is not a target proximity.
Fields forbidden for the selected mode are rejected.

## Check method

`attack` | `saving-throw` | `automatic` on `resolution.method`.

### Selection × method compatibility

Authoritative matrix: [`selection-method-compatibility.ts`](../../src/rpg/content/lib/resolution/selection/selection-method-compatibility.ts).

Three states per cell:

| State         | MVP behavior                                                |
| ------------- | ----------------------------------------------------------- |
| `supported`   | Allowed in authoring and schema                             |
| `deferred`    | Blocked — future capability required (distinct reason code) |
| `unsupported` | Blocked — incompatible with current model                   |

| Selection mode     | Attack      | Saving throw | Automatic |
| ------------------ | ----------- | ------------ | --------- |
| `targets`          | supported   | supported    | supported |
| `point`            | deferred    | supported    | supported |
| `self` (no area)   | unsupported | deferred     | supported |
| `self` (with area) | deferred    | supported    | supported |
| `none`             | unsupported | unsupported  | supported |

Deferred and unsupported combinations must not be silently coerced when selection
mode or method changes — incompatible selections surface through change planning.

### Target proximity (targets mode only)

| Method option  | Allowed target proximity (targets mode) |
| -------------- | --------------------------------------- |
| `melee-spell`  | `touch`, `reach`                        |
| `ranged-spell` | `distance`                              |
| `saving-throw` | any external proximity                  |
| `automatic`    | any external proximity                  |

Proximity does not gate method or application pattern when `selectionMode` is
`self`, `point`, or `none`.

## Application patterns

`applicationPattern.kind: 'projectiles'` requires `distance` target proximity in
**targets** mode. Projectile count is independent of `target.count` — darts/beams
are not extra targets.

## Outcomes

Method determines allowed outcome results (`hit`/`miss`, `failed-save`/`successful-save`,
`applied`). Outcomes reference effects by id with `full` | `half` application amounts.

Saving-throw hosts (monster `save` actions, Death Burst, content traits with
`kind: 'save'`) share the same outcome union: ordered `effect-reference` |
`condition` | `note` rows, optional `repeatSave` on `failed-save`, and optional
`failed-or-successful-save`. Host disposition table → [README § Saving-throw host dispositions](./README.md#saving-throw-host-dispositions).

Publish validation for the shared envelope uses `resolutionValidationMessages`
(`validation.resolution.*`) and `validation.resolutionTarget.*` for targeting
requirements — catalogued in [domain-message-inventory.md](../domain-message-inventory.md).

## Atomic effects

Damage, healing, and temporary hit points. Display copy is recipient-aware via
[`deriveEffectRecipientFromResolution`](../../src/rpg/content/lib/resolution/envelope/effect-context.ts).

### Effect library identity

Effect `id` values are envelope-local (unique within one resolution’s
`effects[]`). Catalog seeds and static templates use explicit semantic ids;
every dynamically authored library row uses `nextResolutionEffectId`. Parse,
hydrate, and normalize paths must not invent ids — draft damage rows require an
explicit `id` like other effect kinds. Full policy table:
[`spell/resolution/README.md`](../../src/rpg/content/spell/resolution/README.md#effect-library-identity).

## Selection policy

Availability predicates live in `selection-availability.ts`. Mode-transition
cleanup is planned in `selection-change-plan.ts` and applied on confirm in the
dashboard hook. See [dashboard authoring doc](../../../../apps/dashboard/src/features/content/spells/resolution/docs/authoring.md).

## Explicit gaps (out of MVP)

Documented as `modeling.gaps` on catalog seeds and in
[`spell-modeling-gap-codes.ts`](../../src/rpg/content/spell/modeling/spell-modeling-gap-codes.ts):

- Dynamic target counts (Eldritch Blast beams)
- Chosen-within-area subsets
- Target exclusions
- Chained secondary targets (Ice Knife burst)
- Moving aura origins (Darkness object mode)
- Wall/path geometry (Wall of Fire)
- Reaction-implied targets (Hellish Rebuke)
- Multi-mode caster choices (Arcane Hand)
