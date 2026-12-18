# content / lib / forms

Cross-type schema-driven form infrastructure for the content catalog. Per-type
`ContentFormDef` modules live in sub-area `lib/` (e.g. `classes/lib/class-form-def.ts`,
`locations/lib/forms/location-form-def.ts`).

## Root seam rule

`forms/` root is reserved for genuinely forms-wide seams that do not yet fit a
stable concern folder. Subfolders are the default for recurring infrastructure;
root is the exception surface (not a prohibition on implementation files).

| Root file                         | Role                                                                                                                                                  |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `organization-form-projection.ts` | Sole cross-consumer authoring projection today (organizations + locations embedded create). Add `projections/` when a second shared projection lands. |

## Concern index

| Folder                                                     | Lookup question                                                                                                          |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| [`registry/`](./registry/)                                 | Where is `ContentFormDef` registered? Tab icons, envelope/id helpers for the write contract?                             |
| [`validation/`](./validation/)                             | Draft sentinels, publish commit validation, tabbed wiring, drift tests (`content-form-test-registry`)                    |
| [`fields/`](./fields/)                                     | Shared scalar field builders; resolution targeting lives in [`fields/resolution/`](./fields/resolution/)                 |
| [`mechanics/`](./mechanics/)                               | [`effects/`](./mechanics/effects/) roll/damage/duration; [`save-authoring/`](./mechanics/save-authoring/) envelope saves |
| [`grants/`](./grants/)                                     | Grant union schema, templates, add-menu, display; typed splits in `equipment/` and `proficiency/`                        |
| [`shells/`](./shells/)                                     | Create/edit shells, layout, session; commit pipeline in [`shells/submit/pipeline/`](./shells/submit/pipeline/)           |
| [`save-diagnostics/`](./save-diagnostics/)                 | Save lifecycle instrumentation and divergence reporting                                                                  |
| [`__tests__/save-lifecycle/`](./__tests__/save-lifecycle/) | Browser save regressions and their [QA guide](../../../../../docs/forms/form-dirty-qa.md)                                |
| [`preview/`](./preview/)                                   | Content preview rail glue (`ContentFormDef.preview`, readiness, sheet/player hosts)                                      |

Deep dive: [form-lib-conventions.md](../../../../../docs/form-lib-conventions.md),
[feature-structure.md § Parent content/lib](../../../../../docs/feature-structure.md).

## System overlay authoring

System edits route through `systemOverlayIntent` + `expectedOverlayRevision`.
[`registry/system-overlay-write-readiness.lib.ts`](./registry/system-overlay-write-readiness.lib.ts)
blocks save when provenance is missing, baseline is incomplete, or revision is
stale. It also rejects `unresolvedOverlay: true` when a caller passes that
signal. Edit shells do not pass it: they load the full list via
`useListQueryResult` and render an alert instead of the form, so
`serializeContentFormInput` is never called for those targets and does not take
the flag. Non-empty API `overlayReadDiagnostics` (identity conflicts, orphaned
seed overrides) render a warning. Save stays available unless readiness or the
API rejects the write (including diagnostic updates that would drop stored
overlay data). `overlayFailures` are a blocking state: the edit shell shows a
destructive alert and does not render the form. Synthetic overview failure rows
use `CONTENT_OVERLAY_FAILURE_ROW_CAMPAIGN_ACCESS` for presentation only (manager
overview table UX); API list responses remain the authority for failure visibility.
Parent-scoped subclass tab lists trust `GET …/subclasses` and do not re-filter failures
client-side. Contract detail:
[`system-overlay/README.md`](../../../../../../packages/contracts/src/rpg/content/lib/system-overlay/README.md).

## `registry/` — ContentFormDef contract

Includes `content-form-registry.ts`, `content-form-key-helpers.ts`, and
`content-form-tab-icons.ts`. Key helpers are not generic utils — they implement
envelope slug, stable nested ids, and edit default stripping at the registered
form write boundary (`ContentFormInputCtx`).

## `shells/` dependency layers

Lower layers are consumed by upper layers (no cycles):

```text
registry/ + validation/              (forms infra, outside shells/)
        ↑
edit/load + host/projection          (L1 — shared resolution; edit/load is cross-lifecycle)
        ↑
session/ + submit/ (+ pipeline/)     (L2 — hooks + commit/write serialization)
        ↑
layout/                              (L3 — shared page form chrome)
        ↑
create/ + edit/ + host/              (L4 — route/modal entry lifecycles)
```

**Watch:** `shells/edit/content-edit-load.ts` is consumed by create, host, and
submit — not edit-only despite its prefix.
