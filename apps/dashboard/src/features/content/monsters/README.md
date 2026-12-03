# content / monsters

Monsters / stat block entries. Part of the [`content`](../README.md) feature; see
[feature-conventions](../../../../docs/feature-conventions.md) for layout.

## Key paths

| Area                                  | Path                                                                                                                                                                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form registry                         | [`lib/monster-form-def.ts`](./lib/monster-form-def.ts)                                                                                                                          |
| Form hub                              | `lib/monster-form-{fields,values,schema,labels,preview}.ts(x)`                                                                                                                  |
| Defined forms tab lib                 | [`lib/creature-forms/`](./lib/creature-forms/) — distinct from parent [`content/lib/forms/`](../lib/forms/)                                                                     |
| Detail read model                     | [`lib/read-model/`](./lib/read-model/) — `monster-display`, detail sections, stat rows                                                                                          |
| Edit-time advisories                  | [`lib/advisories/`](./lib/advisories/) — cross-tab validation + presentation                                                                                                    |
| Rules-facing stat blocks              | [`lib/presentation/`](./lib/presentation/) — entry-heading qualifiers, action/trait rules-facing resolvers; tests in `__tests__/`                                               |
| Equipment tab lib                     | [`lib/equipment/loadout/`](./lib/equipment/loadout/) + [`lib/equipment/catalog/`](./lib/equipment/catalog/) — see [Retained crowded directories](#retained-crowded-directories) |
| Actions tab lib                       | [`lib/actions/`](./lib/actions/) — `sections/`, `draft/`, `list/` + kind verticals; see [action-authoring.md](./docs/action-authoring.md)                                       |
| Action preview builders               | [`lib/actions/previews/`](./lib/actions/previews/) — orchestration hook + pure builders; slot entries under `components/form/actions/**`                                        |
| Actions tab UI                        | [`components/form/actions/action-sections.tsx`](./components/form/actions/action-sections.tsx)                                                                                  |
| Weapon action mode audit              | [`docs/weapon-action-modes.md`](./docs/weapon-action-modes.md)                                                                                                                  |
| Statistics tab lib                    | [`lib/statistics/`](./lib/statistics/)                                                                                                                                          |
| Creature details tab lib              | [`lib/creature-details/`](./lib/creature-details/) (skills, languages, defenses)                                                                                                |
| Traits tab lib                        | [`lib/traits/`](./lib/traits/)                                                                                                                                                  |
| Registered slot entries               | `components/form/slots/**/*.slot.tsx` — see [Form slots](#form-slots)                                                                                                           |
| Cross-tab spellcasting                | [`lib/casting/`](./lib/casting/) — shared ability sources; see [action-authoring.md](./docs/action-authoring.md)                                                                |
| Action authoring map                  | [action-authoring.md](./docs/action-authoring.md) — `actions/{save,spell,legendary,weapon,recharge,…}`                                                                          |
| Publish gate (single module)          | [`lib/resolve-monster-publish-catalog-readiness.lib.ts`](./lib/resolve-monster-publish-catalog-readiness.lib.ts)                                                                |
| Overview list columns                 | [`lib/monsters-overview-columns.tsx`](./lib/monsters-overview-columns.tsx)                                                                                                      |
| Catalog validation / write gates      | [`docs/catalog-validation.md`](./docs/catalog-validation.md)                                                                                                                    |
| Equipment catalog-item swap (planned) | [`.cursor/plans/monster-equipment-catalog-swap.plan.md`](../../../../.cursor/plans/monster-equipment-catalog-swap.plan.md)                                                      |

Routes side-effect-import `monster-form-def.ts` in create/edit chunks — see
[code-splitting.md](../../../../docs/code-splitting.md).

## Form slots

Registration (`kind: 'slot'` objects) stays in `lib/**`. Identities and the
baseline-versus-registry uniqueness rule live in
[form-slot-register.md](../../../../docs/form-slot-register.md).

Entry modules live here:

```text
components/form/slots/
  tabs/  shell/  statistics/  creature-details/  creature-forms/
  traits/  restrictions/  spells/
```

Action slot entries and substantial action UI share
`components/form/actions/` — organize by kind (`attack/`, `spell/`, …),
`shared/`, or `sections/`; `*.slot.tsx` marks Form API integration.

| Concern                                          | Path                                               |
| ------------------------------------------------ | -------------------------------------------------- |
| Tab panels                                       | `statistics/`, `equipment/`, `traits/`, `actions/` |
| Armor body                                       | `statistics/armor-slot.tsx` (not a `.slot.tsx`)    |
| Spell frequency field, picker, entry card        | `spells/`                                          |
| Skill/language parts                             | `creature-details/`                                |
| True form, forms editor, difference presentation | `creature-forms/`                                  |

`slots/creature-forms/forms-shape-shifting.slot.tsx` is the composer. The
publish gate, form-availability control, weapon-proficiency reconciliation,
and spell component requirements are the slot file itself, with no twin.
`castingAbility` is one module with two components. Armor class equipment is
one module with `BodyArmorSlot` and `ShieldSlot`.

No `form/slots/index.ts`. No re-export left at the old path after a move.

## Retained crowded directories

Stress-tested per [directory-organization.md](../../../../docs/directory-organization.md). Production companions belong in owner `__tests__/` / `__stories__/` as slices complete (feature-wide artifact migration may finish nesting after production moves).

| Directory                                                                 |                                 Approx. production files | Disposition                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------- | -------------------------------------------------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/actions/multiattack/`                                                |                                                      13+ | **Keep** — vertical subsystem                                                                                                                                                                                                                                                                                                                                                   |
| `lib/actions/detail-fields/`                                              |                     composers + shared mechanical fields | **Keep**                                                                                                                                                                                                                                                                                                                                                                        |
| `lib/equipment/{loadout,catalog}/`                                        |                                    9 loadout + 3 catalog | **Split** — `loadout/`: picker, plain-stack edits, row projection/status, removal commit/decision, armor-slot replacement, recommendations; `catalog/`: catalog-item swap planning, entry display name, customization copy for removal UI. Loadout calls catalog only for customization semantics (`resolve-equipment-removal-decision` → `equipment-entry-customization.lib`). |
| `lib/statistics/`, `lib/creature-details/`, `lib/traits/`, `lib/casting/` |                                               tab slices | **Keep**                                                                                                                                                                                                                                                                                                                                                                        |
| `components/form/slots/` + `components/form/actions/`                     |                                          high file count | **Keep split** — registration vs slot entry vs editor shells                                                                                                                                                                                                                                                                                                                    |
| `lib/` root hub                                                           | form def hub + write/publish + overview + cross-tab glue | **Keep** — intentional; see [form-lib-conventions.md](../../../../docs/form-lib-conventions.md)                                                                                                                                                                                                                                                                                 |
