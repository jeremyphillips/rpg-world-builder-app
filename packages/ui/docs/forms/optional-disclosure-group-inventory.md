# Optional disclosure group inventory (Phase 6 slice 6F input)

Factual record of group optional disclosure behavior and Phase 5 holdouts that depend on
today's `OptionalDisclosureGroup` implementation (`optional-disclosure-group.client.tsx`,
`optional-disclosure-group.lib.ts`). Slice 6F should migrate shared lifecycle hooks without
rediscovering path or nested-field blockers.

## Shared group mechanics (UI)

| Concern               | Source                                                                           | Behavior today                                                                                                                                                                                                                          |
| --------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Watch / populated** | `optionalGroupPresent`, `optionalGroupPopulated`                                 | Default: group's `name` object path via `useWatch`. `watchPaths`: OR of present objects / populated content at resolved root paths (with `namePrefix`).                                                                                 |
| **Clear paths**       | `resolveOptionalDisclosureClearPaths`                                            | `clearPaths` when set; else `watchPaths`; else `[fullName]` (group `name`). Clears use `setValue(path, undefined, { shouldDirty, shouldTouch, shouldValidate })` then `unregister(path, { keepDefaultValue: true, keepDirty: false })`. |
| **Seed**              | `onOpenChange` when collapsed → open                                             | Runs `seedWhen(formValues)` on `fullName` when `shouldSeedWhen(watched)` (default: empty watched content).                                                                                                                              |
| **Open**              | `manualOpen`, validation under group, `expandWhenPresent`, `expandWhenPopulated` | Validation session expands when issues own group path or nested paths. Reset clears `manualOpen`.                                                                                                                                       |
| **Legend chrome**     | `useOptionalDisclosureGroupLegendChrome`                                         | Open: `FieldGroup` + `legendAction` remove. Collapsed: `OptionalFieldDisclosure`. `sourcePreview` in anatomy stack above nested `FormRhythmStack` when open.                                                                            |
| **Confirm clear**     | `useConfirmBeforeClear`                                                          | `clearingFields: collectDependentClearingFields(item.fields)` — nested leaf paths included in confirm scope.                                                                                                                            |

**Ownership gap (6F):** Group body calls `setValue` / `unregister` directly — slice 6A
records this; 6F should route clears/seeds through shared binder-facing helpers per
[optional-disclosure-ownership.md](./optional-disclosure-ownership.md).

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
