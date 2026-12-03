# Master-detail (`lib/master-detail`)

Shared hooks, DTOs, and pipelines for embedded array editors and nested resource
master–detail rails. Interactive chrome lives in
[`components/master-detail`](../../components/master-detail).

## Dependency direction

```text
components/master-detail  →  lib/master-detail/*
embedded/                 →  metadata/, root DTOs, collection-availability types, campaign-access/
collection-availability/  →  campaign-access count helpers (not FormEmbedded access adapters)
metadata/                 →  facing, contracts identity types (family caption facts stay in domain libs)
detail-body/              →  @rpg/ui FormSectionContext / FormItem wrappers only
```

## Where a new module belongs

| Directory                      | Belongs here if…                                                                                                                                                                         | Does **not** belong if…                                                                     |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Root**                       | Field-array selection/reorder/duplicate/normalize; shared list/editor constants; `MasterDetailListItem`; shared row-key (`resolve-master-detail-row-key`); cross-pipeline row validation | Title/caption formatting; embedded projection; Show/Hide filter; detail `FormSection` depth |
| **`metadata/`**                | Row title resolution, caption facts types, caption projection, source/section labels, shell identity / inline-title **types**                                                            | Persistence/provenance derivation (`resolveEmbeddedRowMeta`); family `resolve*CaptionFacts` |
| **`detail-body/`**             | Detail-column `FormSection` scope, RHF row-prefix context/provider, primary-field wrapping                                                                                               | List panel chrome; caption pipeline                                                         |
| **`embedded/`**                | Field-array → list rows → selected identity; FormEmbedded access config + dialog fields + row-local campaignAccess read                                                                  | Nested-resource identity builders; list Show/Hide; shared row-key; body-row form mapping    |
| **`collection-availability/`** | `MasterDetailAvailabilityPresentation`, filter/pin/state, Show/Hide hooks for any MD collection rail                                                                                     | Persisted `available` / `campaignAccess` form fields; rules-derived inactive reasons        |

Persisted body `available` omit-true mapping and `campaignAccess` form UI live in
[`campaign-access/`](../campaign-access/). Rules-derived inactive reasons live in
`@/lib/availability`.

## Docs

- [master-detail-metadata.md](../../../../docs/master-detail-metadata.md)
- [master-detail-detail-body.md](../../../../docs/master-detail-detail-body.md)
- [availability.md](../../../../docs/availability.md) (master-detail integration)
