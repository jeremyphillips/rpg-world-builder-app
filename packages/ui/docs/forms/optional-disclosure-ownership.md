# Optional disclosure ownership (Phase 6)

Canonical field composition from Phases 1–3 remains the only anatomy owner. Optional
disclosure adds **presence lifecycle** chrome on top of existing family binders and
control adapters — not a second `FieldLayout` or parallel RHF pipeline.

## Ownership map

| Lane                   | Owns                                                                                                                                          | Must not                                                                                               |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Field composition**  | `Field.Root` / `FieldLayout` / `FieldGroup` regions; heading, summary, control, message; rhythm tokens; a11y ids / `aria-describedby`         | Interpret control values or `optionalDisclosure` config for binding                                    |
| **Family binder**      | RHF register / controllers; progressive validation; `assignOnValueChange`; `shouldUnregister`; reset / default hydration                      | Mount a second field shell; read `optionalDisclosure` for control presentation                         |
| **Presence lifecycle** | Collapsed vs open chrome; `manualOpen` / expand rules; add/remove actions; `summary` / `sourcePreview` copy; `confirmBeforeClear` / `addGate` | Own registration, validation, or control-specific clear tokens; dispatch on control `type` for binding |
| **Control adapter**    | Interactive node and control-empty UI (`fieldRenderers` adapters)                                                                             | Read `optionalDisclosure` or presence state                                                            |

**Composition participation:** `OptionalFieldDisclosure` and open group `FieldGroup` shells
fill the same region contracts as standard fields. Do not wrap a second `FormField` /
`FieldLayout` around an already-composed field.

**Runtime order:** composition → binder → presence (requests writes) → control adapter.

Pilot enforcement (assert-only): [`optional-disclosure-pilot-architecture.guard.test.ts`](../../src/form/renderers/presence/optional-disclosure-pilot-architecture.guard.test.ts).

## Binding × presence lifecycle

| Event                         | Owner                                      | Presence may                                     | Presence must not                        |
| ----------------------------- | ------------------------------------------ | ------------------------------------------------ | ---------------------------------------- |
| Collapsed / control unmounted | Binder + composition                       | Show collapsed affordance; omit control content  | Shadow controller “just in case”         |
| Seed-before-mount             | Binder write path                          | Call binder seed/open APIs before adapter mounts | Independent `setValue` / `useController` |
| Clear / remove                | Binder clear + unregister                  | Trigger clear through binder; then collapse      | Invent control-specific clear tokens     |
| Unregister                    | Binder `shouldUnregister`                  | Request unregister via binder after clear        | Bypass binder unregister                 |
| Reset / defaults              | Binder + form defaults                     | Re-derive open/populated from binder values      | Parallel draft surviving reset           |
| Dirty / touched / validate    | Binder + validation ownership              | Rely on binder writes                            | Call validate independently              |
| Multi-path / group paths      | Binder + group `clearPaths` / `watchPaths` | Pass config path lists into binder clears        | Second path map                          |
| Cancel / gates / disabled     | Presence + config gates                    | Abort clear without writing                      | Partial binder clear on cancel           |

Prefer existing APIs (`setValue` options, `assignOnValueChange`, `valueSyncs`, group
`clearPaths` / `watchPaths`) over a presence-specific write layer.

## Compatibility declaration

One authoritative set lists which leaf kinds (and variants) may carry `optionalDisclosure`
for types, dev asserts, and dispatch allowlisting:

[`optional-disclosure-compatibility.lib.ts`](../../src/form/field-config/optional-disclosure-compatibility.lib.ts)

- `number` requires `control: 'stepper'`.
- Not a lifecycle registry — no seed formulas, clear tokens, or empty UI in that file.
- **Proof:** new compatible control = extend the family adapter + add the kind/variant to
  the declaration; presence implementation files stay unchanged.

Canonical-path kinds (`text`, `textarea`, `richtext`, `number`+`stepper`, `joinedPair`,
`select`, `combobox`, `textSuggestions`) **must not** use combination renderers — they run
through shared presence-on-`FormField` / `JoinedPairFieldForm` participation and family-binder
`FieldPresenceWritePort` (guarded in
`optional-disclosure-pilot-architecture.guard.test.ts`). Other compatible kinds (for example
`rollValue`) remain on their legacy combination entrypoints until their migration slices
complete (plan §14.6).

## Absence vocabulary (do not collapse)

| Concept                   | Owner                 | Example                                 |
| ------------------------- | --------------------- | --------------------------------------- |
| Control-empty UI          | Control adapter       | Stepper unbound; select placeholder     |
| Draft absence             | Binder + schema shape | OD remove; clearable joined-pair amount |
| Disclosure presence       | Presence lifecycle    | `expandWhenPopulated`, `manualOpen`     |
| Mechanical incompleteness | Binder compound model | `rollValue` missing dice                |
| Persisted absence         | Persist / normalize   | Omitted optional object on save         |

Do not universally force `undefined` — keep schema- and control-accurate clears.

## Group disclosure inventory

Phase 5 schema optional-disclosure holdouts and path requirements for slice 6F:
[optional-disclosure-group-inventory.md](./optional-disclosure-group-inventory.md).
