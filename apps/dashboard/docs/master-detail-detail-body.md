# Master–detail detail-body anatomy

Structured row editors (class features, species traits, heritage options, monster
actions, monster traits) share one detail-body composition path. The embedded
row builder owns list identity, provenance, persistence, issue counts, and
availability for editors with and without availability controls.

Form-section depth for detail columns is floored in
`lib/master-detail/detail-body/master-detail-detail-form-scope.tsx`; row-prefix
wiring lives in the same folder (`use-master-detail-row-prefix.ts`,
`master-detail-row-prefix.context.tsx`).

## Ownership

| Region                               | Owner                                            | Notes                                                             |
| ------------------------------------ | ------------------------------------------------ | ----------------------------------------------------------------- |
| Identity (title, metadata, overflow) | `MasterDetailEditorShell`                        | Unchanged                                                         |
| Contextual chrome                    | `contextNotice`                                  | Notices, advisories, focus anchors — **outside** the rhythm stack |
| Detail body                          | `MasterDetailDetailBody`                         | One outer `FormRhythmStack`                                       |
| Leading fields                       | Domain `resolveFieldSections` / `fieldSections`  | Optional; rendered before facing                                  |
| Facing                               | `facing` + `StructuredFacingHostPanel`           | Shell-mounted only                                                |
| Primary fields                       | `FormItems` inside `MasterDetailDetailFormScope` | Kind field lists                                                  |
| Primary host                         | `StructuredPrimaryFieldsHostPanel`               | Stable mount for spell picker and similar domain providers        |
| Primary host data                    | `spellPicker` on detail body                     | Data-only spell picker config — no component injection            |

The structured editor panel and the independently persisted resource adapter own
raw shell imports. The subclass tab owns the independent resource adapter. The
dashboard import guard enforces these entry points. Heritage group fields render
in the species tab above the options editor. The shared editors own only their
list, detail, and dialog regions. The list panel owns its headings, empty copy,
count supplement and acquisition trigger. Callers pass text labels, availability
facts, and an `AcquisitionMenuDescriptor` plus host `onSelectItem` (the list
panel adapts that into ButtonDropdown presentation).

## Component map

```text
MasterDetailEditorPanel
└── MasterDetailSelectedRowEditor
    ├── AvailabilityAlert (when inactive)
    ├── contextNotice
    └── MasterDetailDetailBody
        └── FormRhythmStack
            ├── leading FormItems
            ├── StructuredFacingHostPanel
            └── StructuredPrimaryFieldsHostPanel → primary FormItems
```

## Consumers

| Surface                          | Facing                       | Field sections                     |
| -------------------------------- | ---------------------------- | ---------------------------------- |
| `FormEmbeddedMasterDetailEditor` | `facing` prop                | optional `resolveFieldSections`    |
| Class features                   | `useClassFeatureFacingHost`  | `resolveClassFeatureFieldSections` |
| Monster actions                  | `useMonsterActionFacingHost` | all fields in primary              |
| Species traits                   | `useSpeciesTraitFacingHost`  | `resolveFieldSections`             |
| Heritage options                 | none (custom rows only)      | `resolveFieldSections`             |
| Monster traits                   | `useMonsterTraitFacingHost`  | `resolveFieldSections`             |

## Live row resolution

Embedded editors read each field-array row through `readEmbeddedFieldArrayRow` during render (`useEmbeddedMasterDetailRows`). `useWatch` refreshes that render. `getValues` supplies structural keys, such as `kind` and `id`, that the watch payload can omit. Detail fields, availability configuration, list titles, and delete names all use that same live array. Do not memoize it: a stable watch reference would keep an older row for one of those decisions.

Row availability is owned by `MasterDetailAvailabilityCapability` on `MasterDetailEditorIdentity` (resolved in `lib/master-detail/availability/`). Shells render menu toggles and unavailable header status; consumers must not pass legacy availability callbacks, dialog refs, or arbitrary overflow actions.

`resolveEmbeddedAvailabilityFormItems` separates three cases. An editor with no specializer is generic on purpose. A specializer that returns no items for a ready row is generic on purpose. A specializer with no row yet mounts nothing — it does not fall through to the generic switch.

`persistedIdentityRowIdsByPath` and `embeddedSystemOriginRowIds` are saved identity baselines for list provenance. They are not row values and are not used to choose availability behavior.

## Field binding ownership

**At the detail-body render boundary**, the shell rejects **duplicate** effective
RHF paths across leading and primary regions (and the inline title path) before
mounting a conflicting configuration — surfaced as a destructive alert, not a
throw. Visibility uses the same scoped form values as the field renderer,
including parent-relative dependencies. The inline title path belongs to the
editor shell; legacy field lists omit the redundant title field, and explicit
sections that claim that path are rejected as conflicts.

**Missing slot binding declarations** (`boundNames` / `sharedBindingNames`) are
**not** enforced when `MasterDetailDetailBody` mounts primary `FormItems`. That
guarantee lives on:

- Instantiated **array item** field rendering (`enforceUniqueFieldBindings` /
  `findMissingFormItemBindingDeclaration` in the form array path)
- The **content form commit pipeline** (`findContentFormMissingBindingDeclaration`),
  which blocks save before schema parse

Active custom slots must still declare relative `boundNames` (including an empty
list for read-only UI) or `sharedBindingNames` for companions in their own
region — authors and array/commit paths own the check, not detail-body mount.
An array owns its collection and descendant paths; other detail fields cannot
bind paths inside that collection.

See the [slot register](./form-slot-register.md#structured-row-binding-declarations),
[detail-body tests](../src/features/content/components/master-detail/editor/__tests__/master-detail-detail-body.test.tsx),
and the content form commit pipeline tests under
`lib/forms/shells/submit/pipeline/`.

## Prohibitions

- Do not mount `StructuredFacingHostPanel` from feature components.
- Do not mount `MonsterSpellPickerHost` (or other domain primary providers) from master–detail shell modules — use `StructuredPrimaryFieldsHostPanel`.
- Do not import domain feature trees from `components/master-detail/**` production modules; mount through `facing/` or `primary-fields-host/` adapters.
- Do not wrap preview + fields in a domain-owned outer `FormRhythmStack`.
- Do not add margin utilities between facing and fields.

Invalid facing rows and preview guidance copy: [facing-guidance-audit.md](./facing-guidance-audit.md).

See [feature-authoring-architecture.md](../../../docs/feature-authoring-architecture.md).

## Browser regression

The embedded editor [field-error story](../src/features/content/components/master-detail/form-embedded/__stories__/form-embedded-master-detail-editor.stories.tsx)
exercises a routed validation issue and verifies focus, `aria-invalid`, and the
field’s accessible description through the form validation producer. The same
story file includes a failed preview fixture that exercises the canonical
resolver failure and checks the exposed message. In Chromium, the populated fixture placed the
list beside the editor at 1200 pixels and before it at 390 pixels. Enter selected
a row and Escape restored focus to the overflow trigger. The empty editor and
failed monster action preview each exposed one status region. The populated,
field-error, empty, and failed-preview states passed the focused axe scan for
WCAG 2.2 AA and earlier applicable WCAG A and AA tags.
