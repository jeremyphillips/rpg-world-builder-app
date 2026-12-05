# Spell resolution (contracts)

Spell adapter for the shared effect-resolution envelope.

- **Envelope:** [`content/lib/resolution/`](../../lib/resolution/)
- **Closed sets:** [`vocab/resolution/`](../../../vocab/resolution/)
- **Normative rules:** [base.md](../../../../../docs/effect-resolution/base.md)
- **Spell adapter:** [spells.md](../../../../../docs/effect-resolution/spells.md)
- **Layers:** [action-architecture.md](../../../../../docs/action-architecture.md)
- **Tests / fixtures:** `*.test.ts`, `fixtures.ts` in this directory

`spellResolutionSchema` adds spell attack methods, projectiles, and progression
on top of `effectResolutionSchema`.

## Effect library identity

Resolution effect `id` values are **envelope-local**: unique within one
resolution’s `effects[]`, stable for the life of that envelope, and the target
of outcome `effect-reference` rows.

| Path                                                                     | Rule                                                                                                                                  |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Catalog seeds, fixtures, static preset templates                         | Declare semantic ids explicitly (`RESOLUTION_PRIMARY_*` or role-descriptive kebab when multiple same-kind effects share one envelope) |
| Dynamic authoring (append, linked add, first effect in an empty library) | Always opaque via `nextResolutionEffectId(existingIds)` — no “first damage uses primary” branch                                       |
| Preset assignment onto a row                                             | Preserve template effect ids; allocate only the action/trait **row** id                                                               |
| Spell / content duplicate                                                | Preserve the copied envelope’s effect ids (no regenerate/remap in the envelope)                                                       |
| Parse, hydrate, normalize                                                | Never invent or replace effect ids                                                                                                    |

Draft damage rows require an explicit `id` like healing and temporary hit
points (`resolutionDamageEffectDraftSchema` has no default). Callers that add
effects must either set a static semantic id or call `nextResolutionEffectId`
before the row exists.

Authoritative dynamic allocation: [`resolution-effect-id-alloc.ts`](../../lib/resolution/envelope/resolution-effect-id-alloc.ts)
and [`planLinkedEffectAdd`](../../lib/resolution/envelope/linked-effect-plan.ts). Static
definitions must not import or call `nextResolutionEffectId`.
