# Effect resolution docs

Normative documentation for the reusable effect-resolution framework and its
content-type adapters. Action placement and preset provenance →
[action-architecture.md](../action-architecture.md). Trait template inventory (non-normative counts) →
[creature-trait-inventory.md](../creature-trait-inventory.md). Runtime layering →
[runtime-resolution-boundaries.md](../runtime-resolution-boundaries.md).

| Doc                                                            | Audience                                                |
| -------------------------------------------------------------- | ------------------------------------------------------- |
| [base.md](./base.md)                                           | Shared selection, method, outcomes, and recipient rules |
| [spells.md](./spells.md)                                       | Spell `resolution` envelope adapter                     |
| [effect-capability-roadmap.md](./effect-capability-roadmap.md) | Atomic effect build priority and capability links       |
| [class-features.md](./class-features.md)                       | Future — class feature attachment                       |
| [subclass-features.md](./subclass-features.md)                 | Future — subclass feature attachment                    |
| [monster-actions.md](./monster-actions.md)                     | Monster `save` attachment and multiattack sequence      |
| [action-architecture.md](../action-architecture.md)            | Layers, kinds, preset provenance, and what is not built |
| [mechanics-extension-walkthroughs.md](../mechanics-extension-walkthroughs.md) | Shared-effect and host-attachment extension checklists |

**Envelope:** [`src/rpg/content/lib/resolution/`](../../src/rpg/content/lib/resolution/)

**Save method + DC:** [`src/rpg/content/lib/saving-throw/`](../../src/rpg/content/lib/saving-throw/) — host-neutral method and `dcSource` schemas; `resolveSaveDc` / `formatSaveDcDisplay` at the creature runtime boundary.

**Closed sets:** [`src/rpg/vocab/resolution/`](../../src/rpg/vocab/resolution/)

**Spell adapter:** [`src/rpg/content/spell/resolution/`](../../src/rpg/content/spell/resolution/) owns `spellResolutionSchema` (attack method, progression, projectiles). Shared `lib/resolution` must not import spell progression or attack assembly.

**Unrelated:** [runtime-resolution-boundaries.md](../runtime-resolution-boundaries.md) covers character-builder runtime layering.

## Saving-throw host dispositions

Consolidation policy for every surface that attaches `savingThrowResolution` on field `resolution`. Do not add parallel prose-save schemas, deprecated field roots, or `activation.circumstance` — timing stays on `repeatSave.timing`, `effectEnd`, `traitTurnTiming`, and host presentation until a real trigger contract exists.

### Effect library vs outcomes

| Host                                                          | Library (`effects[]`) policy              | Outcomes (conditions, notes, refs, repeat, FoS)        |
| ------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------ |
| Monster action `kind: 'save'` / breath presets                | `damage-only` (descriptor)                | Full shared envelope                                   |
| Death Burst (`death-burst` preset, `config.resolution`)       | `damage-only`                             | Full shared envelope                                   |
| Content trait `kind: 'save'` (monster authored, species body) | `damage-only` (descriptor)                | Full shared envelope — authoring UI required           |
| Spell `resolution`                                            | Unrestricted (`damage`, healing, temp HP) | Schema allows conditions; spell UI lag is out of scope |
| Fear Aura / Stench / Undead Fortitude                         | N/A (formatter-locked sentences)          | Not envelope-editable                                  |

Descriptor policy is enforced in [`refineSaveHostConstraints`](../../src/rpg/content/lib/resolution/envelope-save/save-host-constraints.ts). `damage-only` applies to the **library** only; outcome conditions and notes remain allowed.

### Locked-sentence and specialized presets

| Preset / trait                                    | Disposition                                                                    |
| ------------------------------------------------- | ------------------------------------------------------------------------------ |
| Fear Aura / Stench                                | Keep locked UX; canonical `saving-throw` method + fixed DC fields only         |
| Undead Fortitude                                  | Keep specialized `dcBonus + damage taken` — outside `saveMethodDcSourceSchema` |
| Death Burst                                       | Full envelope on `config.resolution`; `bindingPrefix: 'resolution'`            |
| Legacy prose `savingThrow` on special **actions** | **Removed** — use `kind: 'save'`                                               |
| Legacy prose `savingThrow` on custom **traits**   | **Removed** — use `kind: 'save'`                                               |
| Mucus Cloud / Gibbering                           | Custom / pending — no new vocab                                                |

### Ownership (shared lib)

| Concern                                                       | Owner                                                                                 |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Envelope, outcomes, targeting, requirements, repeat           | `lib/resolution/`                                                                     |
| Validation ids `validation.resolution.*`                      | `resolutionValidationMessages` in `lib/resolution/validation-messages.ts`             |
| Target requirement ids `validation.resolutionTarget.*`        | `requirements/target-requirements.ts` + `requirements/requirement-target-messages.ts` |
| Spell-form-only field copy `validation.spellResolutionForm.*` | Dashboard `resolution-form-messages.ts` — unchanged by consolidation                  |
| Spell envelope composition                                    | `spell/resolution/schema.ts` only                                                     |

### Authoring composition (dashboard)

Hosts pass [`deriveEnvelopeSaveAuthoringBinding`](../../src/rpg/content/lib/resolution/envelope-save/envelope-save-authoring-binding.ts) + eligibility into `composeEnvelopeSaveAuthoringFields` — see [form-lib-conventions.md](../../../../apps/dashboard/docs/form-lib-conventions.md#structured-trait-and-monster-save-mechanics).
