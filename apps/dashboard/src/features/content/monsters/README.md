# content / monsters

Monsters / stat block entries. Part of the [`content`](../README.md) feature; see
[feature-conventions](../../../../docs/feature-conventions.md) for layout.

See the [creature type recommendation proposal](./docs/creature-type-recommendations.md) for SRD evidence and the [implementation specification](../../../../../../docs/roadmap/creature-type-recommendations-plan.md) for UI behavior, copy and verification.

## Key paths

| Area                                  | Path                                                                                                                                                                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form registry                         | [`lib/form/monster-form-def.ts`](./lib/form/monster-form-def.ts)                                                                                                                |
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
| Overview list columns                 | [`lib/overview/monsters-overview-columns.tsx`](./lib/overview/monsters-overview-columns.tsx)                                                                                    |
| Catalog validation / write gates      | [`docs/catalog-validation.md`](./docs/catalog-validation.md)                                                                                                                    |
| Equipment catalog-item swap (planned) | [`.cursor/plans/monster-equipment-catalog-swap.plan.md`](../../../../.cursor/plans/monster-equipment-catalog-swap.plan.md)                                                      |

Routes side-effect-import `monster-form-def.ts` in create/edit chunks — see
[code-splitting.md](../../../../docs/code-splitting.md).

## Verification

### Routes

| Route module                                                     | Companion                                                                            |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [`routes/monsters-overview.tsx`](./routes/monsters-overview.tsx) | [`routes/__tests__/monsters-overview.test.tsx`](./routes/monsters-overview.test.tsx) |
| [`routes/monster-detail.tsx`](./routes/monster-detail.tsx)       | [`routes/__tests__/monster-detail.test.tsx`](./routes/monster-detail.test.tsx)       |
| [`routes/monster-create.tsx`](./routes/monster-create.tsx)       | lib integration (below) — thin `ContentCreateShell` delegate                         |
| [`routes/monster-edit.tsx`](./routes/monster-edit.tsx)           | lib integration (below) — thin `ContentEditShell` delegate                           |

Create/edit routes do not have dedicated `routes/__tests__` smoke files. Overlay,
TabbedForm shell, and persist behavior are covered at the same production boundary
in `lib/__tests__/`:

| Integration                                                                                                                  | Covers                                      |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| [`monster-create-persist-payload.integration.test.tsx`](./lib/__tests__/monster-create-persist-payload.integration.test.tsx) | Create TabbedForm + persist payload         |
| [`monster-edit-failed-persist.integration.test.tsx`](./lib/__tests__/monster-edit-failed-persist.integration.test.tsx)       | Edit load, overlay baseline, failed persist |
| [`monster-system-overlay-intent.integration.test.ts`](./lib/__tests__/monster-system-overlay-intent.integration.test.ts)     | System overlay intent envelope              |

[`monster-form.integration.test.tsx`](./lib/__tests__/monster-form.integration.test.tsx)
is registry round-trip only (traits/actions wire) — not a substitute for create/edit
route or overlay coverage.

### Spells dual tree

Spell UX and Form slot registration are intentionally split:

| Tree               | Path                                                               | Role                                                                                                                                                 |
| ------------------ | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Picker / field UX  | [`components/form/spells/`](./components/form/spells/)             | Drawer host, entry card actions, frequency control slots + metadata, picker context — tests in `spells/__tests__/`, stories in `spells/__stories__/` |
| Form registrations | [`components/form/slots/spells/`](./components/form/slots/spells/) | `component-requirements.slot.tsx` — thin `kind: 'slot'` wrappers that bind array paths to the UX tree                                                |

Action spell editors compose the UX tree directly; spell **frequency** registers as a
group `FormItem[]` from `lib/actions/spell/monster-spell-frequency-fields.ts` (control
slots under `components/form/spells/`); **component requirements** still register through
`slots/spells/*.slot.tsx` from `lib/actions/detail-fields/`.

### Hooks (companion coverage)

| Hook / module                                                                                                                                                                      | Dedicated test                                                                                                   | Indirect coverage                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`use-monster-equipment-entry-actions.tsx`](./hooks/use-monster-equipment-entry-actions.tsx)                                                                                       | —                                                                                                                | [`components/form/equipment/__tests__/equipment-panel.test.tsx`](./components/form/equipment/__tests__/equipment-panel.test.tsx), armor slot sync/replacement tests |
| [`use-monster-creature-details-skills-slot.ts`](./hooks/use-monster-creature-details-skills-slot.ts)                                                                               | —                                                                                                                | [`components/form/slots/creature-details/__tests__/skills.slot.test.tsx`](./components/form/slots/creature-details/__tests__/skills.slot.test.tsx)                  |
| [`use-monster-skill-catalog-slot-data.ts`](./hooks/use-monster-skill-catalog-slot-data.ts)                                                                                         | —                                                                                                                | skills slot test + parent skills hook                                                                                                                               |
| [`use-monster-forms-lifecycle.tsx`](./hooks/use-monster-forms-lifecycle.tsx)                                                                                                       | [`hooks/__tests__/use-monster-forms-lifecycle.test.tsx`](./hooks/__tests__/use-monster-forms-lifecycle.test.tsx) | —                                                                                                                                                                   |
| [`monster-forms-lifecycle-provider.tsx`](./hooks/monster-forms-lifecycle-provider.tsx), [`use-monster-forms-lifecycle-context.ts`](./hooks/use-monster-forms-lifecycle-context.ts) | —                                                                                                                | forms editor / true-form designation tests mount `MonsterFormsLifecycleProvider`; context guard is a thin `useContext` throw                                        |

### Suite regression

Run from `apps/dashboard`:

```bash
pnpm exec vitest run --bail=0 --config vitest.node.config.ts src/features/content/monsters
pnpm exec vitest run --bail=0 --config vitest.jsdom.config.ts src/features/content/monsters
```

**Proxy browser** (node project): [`lib/statistics/__tests__/monster-form-validation-proxy.browser.test.ts`](./lib/statistics/__tests__/monster-form-validation-proxy.browser.test.ts) runs only with `pnpm dev` on `:8080` and root `.env.local` (`DEV_AGENT_*`); otherwise those two tests are skipped. See [agent-browser.md](../../../../../docs/agent-browser.md#monster-route-validation-proxy-browser).

**Stale paths** after directory moves (expect no hits):

```bash
rg 'monsters/lib/forms/' apps/dashboard packages tools docs
rg 'monsters/lib/actions/validation/' apps/dashboard packages tools docs
```

**Monster path guards** (repo root):

```bash
pnpm --filter @rpg/dashboard exec vitest run --bail=0 \
  src/test/trait-eslint-guard.test.ts \
  src/test/monster-acquisition-eslint-guard.test.ts
```

Verification companions live under nested `__tests__/` / `__stories__/` per [verification-artifacts.md](../../../../../docs/verification-artifacts.md).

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
