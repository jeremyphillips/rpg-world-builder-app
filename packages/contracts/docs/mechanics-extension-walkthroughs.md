# Mechanics extension walkthroughs

Developer-facing checklists for extending actions, traits, effects, grants, and
facing surfaces without duplicating owner policy. Normative rules live in the
authoritative docs named in each walkthrough — this file records **who owns each
decision** and the **minimum files** to touch.

Related map: [structure.md](./structure.md#domain-policy-map-actions-traits-grants),
[action-architecture.md](./action-architecture.md),
[creature-trait-inventory.md](./creature-trait-inventory.md),
[effect-resolution/README.md](./effect-resolution/README.md),
[runtime-resolution-boundaries.md](./runtime-resolution-boundaries.md).

---

## 1. Variant under an existing definition

**Example:** a new recognized preset under the Breath Weapon family (`breath-weapon`).

| Decision | Owner |
| -------- | ----- |
| Variant id, label, default resolution payload | Action preset family registration (`action-preset-family-registrations.ts` + preset module beside the family) |
| Section eligibility (`kind: save` in Actions) | `MONSTER_SECTION_KINDS` / `section-tuples.ts` (unchanged when variant reuses `save`) |
| Acquisition menu copy and `AcquisitionSelection` | Scoped offer API (`preset-offers.ts`) + dashboard acquisition adapter for monster actions |
| Editor fields and publish validation | Dashboard monster action authoring (save composer bound to family defaults) |
| Display name / `recognizedPresetId` | Mechanical definition registry + `readRegisteredIdentity` |

**Minimum changed files (fixture dry run):**

- `packages/contracts/src/rpg/content/monster/action/presets/` — register variant on the existing `breath-weapon` family module.
- `packages/contracts/src/rpg/content/monster/action/presets/action-preset-family-registrations.ts` — import order / registration wiring if a new module is added.
- Targeted tests under `packages/contracts/src/rpg/content/monster/action/__tests__/` — variant id, defaults, and section policy.
- Dashboard: `apps/dashboard/src/features/content/monsters/lib/actions/acquisition/` — only when menu projection or disabledReason rules need the new preset label.

**Verify:** acquisition copies defaults once; `familyId` / `recognizedPresetId` persist; removing the variant or supplying a foreign preset id fails at the family owner, not in a dashboard string map.

---

## 2. Direct action or additional legal section

**Example:** a new action kind allowed in Bonus Actions, or an existing kind newly legal in a second section.

| Decision | Owner |
| -------- | ----- |
| Stored payload shape | `rpg/content/monster/action/` kind schema |
| Section eligibility | `section-tuples.ts` tuple membership (`MONSTER_SECTION_KINDS`) |
| Repeatability / singleton locks | `action-repeatability.ts` |
| Acquisition offers (direct `create:{kind}`) | Mechanical definition / scoped offers when the kind is menu-listed |
| Stat-block sentences | `rpg/runtime/monster/` formatters for the kind |

**Minimum changed files:**

- Kind schema module under `packages/contracts/src/rpg/content/monster/action/`.
- `section-tuples.ts` — add kind to the accepting section tuple(s).
- `action-repeatability.ts` when the kind needs a singleton or per-section lock.
- `packages/contracts/src/rpg/runtime/monster/` — formatter + tests.
- Dashboard action field matrix / acquisition tests when the add menu must surface the kind.

**Verify:** wrong-section placement fails publish validation; repeatability matches `action-repeatability.ts`; no parallel preset registration is required for direct (non-family) kinds.

---

## 3. Shared effect supported by selected hosts

**Example:** a new atomic effect on the shared envelope, admitted only on monster saves and trait saves.

| Decision | Owner |
| -------- | ----- |
| Effect schema and vocabulary closed set | `rpg/vocab/resolution/` + `effectResolutionSchema` |
| Per-host effect union membership | Each host schema (monster save action, `saveContentTraitSchema`, spell adapter when applicable) |
| Editor / capability projection | Dashboard save composer (`composeEnvelopeSaveAuthoringFields`) scoped by host capability |
| Facing / preview formatters | Host-specific runtime presentation modules |

**Minimum changed files:**

- `packages/contracts/src/rpg/content/lib/resolution/` — envelope or effect branch.
- Each accepting host under `packages/contracts/src/rpg/content/monster/action/` or `grants.ts` trait save branch.
- `packages/contracts/src/rpg/content/lib/resolution/envelope/__tests__/` — host-negative fixtures (missing handler on one host must fail that host's check).
- Dashboard save composer registration when a new binding path is required.

**Verify:** one payload definition; each accepting host has validation + editor + facing policy; unrelated spell progression and unauthorized hosts stay unchanged.

---

## 4. Portable trait and grant

**Example:** a sense template or atomic `ContentGrant` kind granted from species and monster hosts.

| Decision | Owner |
| -------- | ----- |
| Template / grant atomic shape | `rpg/content/creature/traits/` registry or `contentGrantSchema` union in `grants.ts` |
| Host attachment rules | Species / monster trait schemas; heritage rejection policy for saves |
| Occurrence expansion | `runtime/creature/grants/occurrences.ts` (`expandGrantOccurrences`) |
| Builder cohort + choices | `collectActiveCharacterGrants`, `resolveChoiceSetsFromActiveCohort` / `active-grant-choice-sets.ts` |
| Finalize application | Domain `assemble-*.ts` modules (proficiencies, spells, equipment, …) |

**Minimum changed files:**

- Contracts: template registration or new `ContentGrant` kind in `grants.ts`; creature grant tests.
- `collect-active-character-grants.ts` only when a new **source** binding is required (prefer reusing existing trait/feature walkers).
- One domain `assemble-{domain}.ts` + creature primitive if the grant produces sheet rows.
- Dashboard: `persistedGrantGroupField` bindings in `persisted-grant-fields.ts` (not the retired flat-row converter).

**Verify:** duplicate grant rows remain distinct occurrences; unlock levels and source removal update cohort eligibility; optional negative fixture omits application policy and fails at the owning assembler test.

Class-feature template attachment outside current product scope requires an isolated capability fixture with explicit owning-class unlock — see [runtime-resolution-boundaries.md](./runtime-resolution-boundaries.md#grant-infrastructure-character-builder).

---

## 5. New facing surface or equipment property

**Example:** a trait rules block voice adapter, or a configurable weapon on-hit property.

| Decision | Owner |
| -------- | ----- |
| Typed rules document blocks | `rpg/runtime/facing/` |
| Equipment property definition + instance preset | `rpg/content/equipment/` magic property modules |
| On-hit effect contribution | `resolveEquipmentMagicPropertyOnHitEffects` + [magic-properties.md](./magic-properties.md) |
| Dashboard typed renderer | Feature-facing components; [facing-guidance-audit.md](../../../apps/dashboard/docs/facing-guidance-audit.md) |

**Minimum changed files:**

- Facing: block union or adapter under `packages/contracts/src/rpg/runtime/facing/`.
- Equipment: property definition registration + eligibility on item kinds.
- Dashboard: equipment authoring fields and read-model preview tests.

**Verify:** rendering uses typed documents; on-hit contributions flow through the equipped-source profile; extensions do not register save DC math or rename authored catalog rows in unrelated domains.