# Optional disclosure group inventory (Phase 6 slice 6F input)

Factual record of group optional disclosure behavior and Phase 5 holdouts that depend on
today's `OptionalDisclosureGroup` implementation (`optional-disclosure-group.client.tsx`,
`optional-disclosure-group.lib.ts`). Slice 6F should migrate shared lifecycle hooks without
rediscovering path or nested-field blockers.

## Shared group mechanics (UI)

| Concern               | Source                                                                           | Behavior today                                                                                                                                                                                                                                    |
| --------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Watch / populated** | `optionalGroupPresent`, `optionalGroupPopulated`                                 | Default: group's `name` object path via `useWatch`. `watchPaths`: OR of present objects / populated content at resolved root paths (with `namePrefix`).                                                                                           |
| **Clear paths**       | `resolveOptionalDisclosureClearPaths`                                            | `clearPaths` when set; else `watchPaths`; else `[fullName]` (group `name`). `useGroupFieldPresenceCommands.requestRemove` clears each path with `setValue(path, undefined, { shouldDirty, shouldTouch, shouldValidate })` only — no `unregister`. |
| **Seed**              | `onOpenChange` when collapsed → open                                             | Runs `seedWhen(formValues)` on `fullName` when `shouldSeedWhen(watched)` (default: empty watched content).                                                                                                                                        |
| **Open**              | `manualOpen`, validation under group, `expandWhenPresent`, `expandWhenPopulated` | Validation session expands when issues own group path or nested paths. Reset clears `manualOpen`.                                                                                                                                                 |
| **Legend chrome**     | `useGroupFieldPresenceChrome`                                                    | Collapsed and open: `FieldGroup`. Collapsed add/remove affordance and open `legendAction` from `useGroupFieldPresenceCommands`. `sourcePreview` in anatomy stack above nested `FormRhythmStack` when open.                                        |
| **Confirm clear**     | `useConfirmBeforeClear`                                                          | `clearingFields: collectDependentClearingFields(item.fields)` — nested leaf paths included in confirm scope.                                                                                                                                      |

**Ownership (6F):** Optional disclosure has two shared paths: **leaf** fields route through
`renderRegisteredField` (`useValueCommands`); **groups** render `FieldGroup` and delegate seed,
clear, and legend chrome to `useGroupFieldPresenceCommands` via `useGroupFieldPresenceChrome`
(`FieldPresenceCommands`). This inventory is group-focused; leaf behavior is in
[forms.md](../forms.md#optional-disclosure-structure). `optional-disclosure-group.client.tsx`
must not call `setValue` / `unregister` directly (enforced in
`optional-disclosure-pilot-architecture.guard.test.ts`).

## §14.9 reassessment (slice 6F)

| Holdout                                        | Combo-renderer dependence?                                    | Shared presence contract fit                                                                                                               | Action                                                          |
| ---------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `culture.naming.personalNameComponents`        | No — schema `kind: 'group'` + nested `chips` on the same path | Yes — `watchPaths` default, `expandWhenPopulated`, `clearPaths` on group `name`; chips adapter stays control-only                          | Keep Phase 5 classification; no combo workaround                |
| `omittedComponents`                            | No — group OD + control-slot checkboxes                       | Yes — group write port clears array path; slots use existing `setValue` in control layer only                                              | Keep; confirm-clear still uses `collectDependentClearingFields` |
| Recharge / `limitedUse` / `_rechargeThreshold` | No — group OD + multi-path control slot                       | Yes — `watchPaths: ['limitedUse.minRoll']`, `clearPaths: ['limitedUse']` map to group binder clears; slot writes stay in dashboard control | Keep; populated signal is nested path, not combo leaf OD        |

None of these holdouts require combo renderers or private presence `setValue` in group chrome.
Prefer extending group config (`watchPaths` / `clearPaths` / `seedWhen`) over new transitional OD modules.

## `culture.naming.personalNameComponents`

- **Config:** `apps/dashboard/.../species-culture-personal-name-components-form-fields.ts`
- **Shape:** `kind: 'group'`, `name: personalNameComponents` (schema field constant),
  `optionalDisclosure.intent: 'add'`, `expandWhenPopulated: true`,
  `clearPaths: [personalNameComponents]` (same path as group `name`).
- **Nested field:** Single `chips` field with **same `name`** as the group object path
  (`personalNameComponents` array in RHF).
- **watchPaths:** Omitted — populated/clear default to group `name`.
- **Dependence risk:** Chips multivalue inside collapsed OD group; not a compatible leaf
  kind for scalar OD. Relies on group `expandWhenPopulated` on array content, not combo
  leaf renderers.

## `omittedComponents` (monster spell)

- **Config:** `monster-spell-component-form-fields.tsx` —
  `name` param (default `omittedComponents`), `clearPaths: [name]`, `expandWhenPopulated: true`.
- **Nested fields:** `monsterSpellComponentOmissionFields` — display caption + `row` of
  **control slots** (`composition: 'control'`) with checkboxes bound to the same
  `omittedComponents` array path via `useFieldControlProps` + `setValue`.
- **watchPaths:** Omitted — defaults to group `name`.
- **Dependence risk:** Slot controls write normalized array or `undefined` when empty;
  group clear must unregister the array path without leaving slot-local state. Confirm
  clear walks nested slot `boundNames` / field names via `collectDependentClearingFields`.

## Recharge / `_rechargeThreshold` / `limitedUse`

- **Config:** `monster-action-recharge-field.tsx` — optional branch:
  `name: 'limitedUse'`, `seedWhen: () => MONSTER_RECHARGE_SEED`,
  `shouldSeedWhen: (value) => completeRecharge(value) === undefined`,
  `expandWhenPopulated: true`, `watchPaths: ['limitedUse.minRoll']`,
  `clearPaths: ['limitedUse']` (whole object, not threshold slot path).
- **Nested field:** Control slot `_rechargeThreshold` with `boundNames: ['limitedUse']`,
  renders `MonsterActionRechargeControlSlot` (multi-path writes under `limitedUse`).
- **Dependence risk:** Populated signal reads **nested** `limitedUse.minRoll` while group
  `name` is `limitedUse` object; clear wipes entire `limitedUse` including uses/recharge
  kind siblings. Included vs optional presentations differ (included group has no OD, uses
  heading action for remove).

## Tests referencing group OD

- `packages/ui/src/form/containers/optional-disclosure-group.form.test.tsx`
- Dashboard: `species-culture-personal-name-components-form-fields.config.test.ts`,
  `monster-spell-component-form-fields.test.ts`, `monster-action-recharge-field.test.ts`
