# `content/lib/table-builder` (authoring domain)

Draft shapes, host configuration, and **draft → grid** projectors for the
table-builder UI. **Public entry:** [`index.ts`](./index.ts).

## Public (sealed on `index.ts`)

Draft helpers, `TableBuilderHostConfig` (+ types hosts annotate),
`TableBuilderKind` / `TableBuilderSavedTable`, `tableBuilderKindLabel`, column/cell
draft utilities.

## Private (not on index)

Host context/provider hooks, copy, kind radio UI, form schema/resolver,
`flattenFormTouchedPaths`, persistence mappers unless promoted explicitly.

## Dependencies

May import [`lib/tables`](../tables/) for shared DTO/tier policy. Must **not**
import the table-builder **component** subsystem or campaign dashboard bridges.

Cross-feature domain consumers use `@/lib/table-builder/domain` (re-export of this
public entry only).
