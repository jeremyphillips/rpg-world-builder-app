# `content/lib/tables` (neutral presentation)

Shared **contract → grid** presentation for progression and general tables.
**Public entry:** [`index.ts`](./index.ts).

## Owns

- `TableGridPresentation` DTO and row guards
- Contract projectors (`progressionTableToGridPresentation`, `generalTableToGridPresentation`)
- Tier label and presentation-row policy (`formatProgressionTierSeparatorLabel`,
  `withTierSeparatorAfterStandardMax`, `presentationIncludesExtendedLevels`)

## Independence

Must import **neither** `lib/table-builder` nor React / `components/**`.
Allowed dependents: `lib/table-builder` (draft → same DTO), `components/tables`
(read UI), `components/table-builder/preview`, domain detail views.

Draft-tolerant projectors stay in [`lib/table-builder/`](../table-builder/).
