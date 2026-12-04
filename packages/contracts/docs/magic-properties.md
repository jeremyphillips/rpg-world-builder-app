# Magic properties (equipment instances)

Magic property **presets** live in `@rpg/catalog` (`loadSeedMagicProperties`, `createMagicPropertyDefinitionProvider`). Persisted instances store `{ kind: 'preset', propertyId }` only; name, description, and mechanical bonuses resolve at read time through the provider.

**Custom properties** are inline `{ kind: 'custom', customId, name, description }` and never produce mechanical effects in V1.

## Fixed vs configurable on-hit

Definitions without `configuration` are **fixed** presets. They may carry `effects` and/or a definition-level `onHit` rider. Instance presets store `{ kind: 'preset', propertyId }` only; they must not carry `onHit`.

`configuration: { kind: 'on-hit' }` marks a **configurable** weapon property. The definition has no `effects` and no definition-level `onHit`. The instance preset may carry `onHit` using `attackOnHitDraftSchema` while editing and must satisfy `attackOnHitSchema` on publish.

[`resolveEquipmentMagicPropertyOnHitEffects`](../src/rpg/content/equipment/instance/resolve-equipment-magic-property-on-hit-effects.ts) walks only **resolved** (applicable) presets in list order. Fixed presets contribute `definition.onHit`; configurable presets contribute `entry.onHit`. Incomplete rows are omitted. Property cards, the equipment effects summary, and weapon attack profiles all read this result — attack resolution still concatenates action effects first, then property rows.

Compact presentation for resolved rows lives on [`formatAttackOnHitEffectCompactSegment`](../src/rpg/primitives/mechanics/attack-on-hit-format.ts) and [`formatAttackOnHitEffectSummarySegment`](../src/rpg/primitives/mechanics/attack-on-hit-format.ts) beside the on-hit contract.

## Invariants

- `magical: true` is required when `magicProperties` is non-empty; magical with zero properties is valid.
- At most one **enhancement** preset per instance (validated on write via `validateEquipmentMagicProperties`).
- At most one manual `adjustments` row per `target` (`attack_roll`, `damage_roll`, `armor_class`).
- Enhancement contributions are derived from presets and must not be duplicated into `adjustments`.
- Optional `onHit` on a preset is unconditional extra damage, a condition, or a note. It uses the attack profile, not a second calculator. A rider that applies only while a weapon is active, such as Flame Tongue's extra fire, stays in `description` until activation-aware resolution exists.

## Stacks

Equipment entries are **stacks** of identically configured copies. Customizing one copy of a quantity &gt; 1 stack uses editor **scope** (`one` splits via `splitEquipmentEntry`; `all` edits in place). Picker **loadout** mode adjusts only the canonical **plain** stack (`findCanonicalPlainEntry`).

See `summarizeEquipmentStacks` in `packages/contracts/src/rpg/runtime/creature/equipment/equipment-stack.ts` and [equipment-loadout.md](./equipment-loadout.md) for loadout architecture and variant labeling.

## Warnings

Non-blocking warnings come from `resolveEquipmentEffectWarnings`. They appear only when the
relevant rules calculation supports the message:

- **Above standard enhancement (+3):** only when an applicable enhancement preset contributes to
  that target's total (not for a standalone high manual modifier alone).
- **Damage floor:** when derived minimum weapon damage can fall below 1.
- **Body armor / shield AC:** when full AC resolution confirms the piece would net-worsen AC.

## Editor UI (dashboard)

In `EquipmentInstanceEditorDrawer`, enhancement bonuses are derived from presets and are not
editable adjustment cards. When a preset and a manual adjustment share a target, a
**Combined modifiers** block lists per-target totals and names both sources.

Magic properties removed by turning **Magic item** off are dropped on **Done** (the editor
session), not on page Save.
