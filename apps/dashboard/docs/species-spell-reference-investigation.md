# Species heritage spell reference — investigation (2026-11-28)

Static trace for Tiefling → Abyssal → Hold Person (`srd-cc-5.2.1:hold-person`) and grant
`spellIds` consumer audit. **Producer conclusion (verified):** display-only — combobox lacked
`resolveOptionLabel` against `spellCatalogById`. Mounted heritage + grant integration tests and
species edit persist test confirm the fix; API `speciesValidateBeforeWrite` enforces bogus ids.

## Tiefling seed path

- Catalog: `packages/catalog/src/species/data/srd-cc-5.2.1/species.json` — fiendish legacy
  abyssal option grants `spellIds: ["srd-cc-5.2.1:hold-person"]` at level 5.
- Form path: `heritage.options[N].grants[M].spellIds[K]` (flattened from grant groups).

## Issue producer (inferred)

| Producer          | Assessment                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Client display    | **Primary.** Grant combobox uses `referenceSpellFieldOptions` (`forReference()` only) without `resolveOptionLabel`; persisted ids fall back to raw value in `combobox-field.lib.ts`. |
| Row header        | Uses `buildGrantSpellReferencePresentationFromAuthoring` + `spellCatalogById` — correct when ctx is ready.                                                                           |
| Client validation | Species schema has no `collectSpellReferenceIssues`; unlikely source of false `unknown_spell` on evaluate alone.                                                                     |
| API               | Species writes use `assertContentSpellReferences` in `species-write-hooks.ts`.                                                                                                       |

## Grant `spellIds` consumers

| Surface                     | Location                                       | `resolveOptionLabel`                       |
| --------------------------- | ---------------------------------------------- | ------------------------------------------ |
| Grant editor                | `grant-form-fields.ts`                         | **No**                                     |
| Class spell recommendations | `class-spellcasting-recommendations-field.tsx` | **No** (audit; factory if combobox-shaped) |

## Client `collectSpellReferenceIssues`

| Type             | Client                              | API assert                |
| ---------------- | ----------------------------------- | ------------------------- |
| Monster          | Yes (`collectMonsterCatalogIssues`) | Yes                       |
| Species          | No                                  | Yes                       |
| Class / subclass | No                                  | Yes                       |
| Feat             | No                                  | No spell assert on writes |

## Fix branch

Proceed **display-only** first: `authoredSpellReferenceComboboxField` + shared
`spellReferencePresentationFromCtx`. Open ctx or shared client collector slices only if mounted
repro proves stale `formCtx` or false validation.
