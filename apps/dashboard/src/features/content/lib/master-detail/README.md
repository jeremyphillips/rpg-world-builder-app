# Master-detail (`lib/master-detail`)

Shared hooks, DTOs, and pipelines for embedded array editors and nested resource
master–detail rails. **Interactive chrome and three-tier imports** live in
[`components/master-detail`](../../components/master-detail/README.md) — external
UI consumers import that subsystem barrel only.

## UI boundary (components)

ESLint on the dashboard blocks, for code outside the subsystem:

- deep imports to family modules or `internal/**`;
- cross-family `internal/**` imports inside the subsystem;
- importing the subsystem barrel from inside `components/master-detail/**`;
- `NestedResourceMasterDetailEditor` from the barrel except
  `class-subclasses-tab` (and index re-exports).

Presentation helpers that stay family-private (detail-body layout, list row
chrome) are **not** lib concerns — see the components README tiers table.

## Acquisition (domain → list presentation)

Domain menus use `AcquisitionMenuDescriptor` (`label`, `groups`, `options`) from
[`lib/acquisition`](../acquisition). Host modules attach selection policy
(`onSelectItem`). **`adapt-master-detail-acquisition.ts`** in
`components/master-detail/list/` is the only master-detail adapter:
options → `ButtonDropdown` rows, default `supportingWrap` / `searchNoun`, and
group filtering for the list panel.

## Dependency direction

```text
components/master-detail  →  lib/master-detail/*
field-array/              →  root selection helpers
embedded/                 →  metadata/, root DTOs, collection-availability types, campaign-access/
collection-availability/  →  root selection helpers; campaign-access count helpers
                           (not FormEmbedded access adapters)
metadata/                 →  facing, contracts identity types (family caption facts stay in domain libs)
detail-body/              →  @rpg/ui FormSectionContext / FormItem wrappers only
```

Domain feature folders build caption facts and field sections; they consume lib +
components barrels — they do not import `components/master-detail/**/internal/**`.

## Where a new module belongs

| Directory                      | Belongs here if…                                                                                                                                                              | Does **not** belong if…                                                                                                          |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Root**                       | Shared list/editor constants and nouns; `MasterDetailListItem`; selection helpers used across pipelines; cross-pipeline row validation                                        | Field-array orchestration internals; title/caption formatting; embedded projection; Show/Hide filter; detail `FormSection` depth |
| **`field-array/`**             | `useMasterDetailArray` and its reorder / normalize / duplicate helpers                                                                                                        | Selection math shared with collection-availability; list DTOs                                                                    |
| **`metadata/`**                | Row title resolution, caption facts types, caption projection, source/section labels, shell identity / inline-title **types**                                                 | Persistence/provenance derivation (`resolveEmbeddedRowMeta`); family `resolve*CaptionFacts`                                      |
| **`detail-body/`**             | Detail-column `FormSection` scope, RHF row-prefix context/provider, primary-field wrapping helpers                                                                            | List panel chrome; caption pipeline; React panel composition (→ `editor/internal/detail-body.tsx`)                               |
| **`embedded/`**                | Field-array → list rows → selected identity; FormEmbedded access config + dialog fields + row-local campaignAccess read; list/persisted row-key (`resolveMasterDetailRowKey`) | Nested-resource identity builders; list Show/Hide; body-row form mapping                                                         |
| **`collection-availability/`** | `MasterDetailAvailabilityPresentation`, filter/pin/state, Show/Hide hooks for any MD collection rail                                                                          | Persisted `available` / `campaignAccess` form fields; rules-derived inactive reasons                                             |
| **`availability/`**            | `MasterDetailAvailabilityCapability`, `resolveEmbeddedMasterDetailAvailabilityCapability`, sealed dialog host, `MasterDetailRowMenuExtensions`                                | Only owner constructs capability kinds (`unsupported`, `boolean`, `access-settings`, `restricted`); shells render menu + header  |

Persisted body `available` omit-true mapping and `campaignAccess` form UI live in
[`campaign-access/`](../campaign-access/). Rules-derived inactive reasons and rail
badge DTOs live in `@/lib/availability`.

Verification companions nest under `__tests__/` in each ownership directory
([verification-artifacts.md](../../../../../../docs/verification-artifacts.md)).

## Docs

- [master-detail-metadata.md](../../../../docs/master-detail-metadata.md)
- [master-detail-detail-body.md](../../../../docs/master-detail-detail-body.md)
- [availability.md](../../../../docs/availability.md) (master-detail integration)
- [directory-organization.md § Complex component organization](../../../../../../docs/directory-organization.md#complex-component-organization) (subsystem convention; master-detail PoC limitations)
