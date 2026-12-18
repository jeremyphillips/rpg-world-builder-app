# Form lib conventions (dashboard features)

Part of feature layout — see [feature-structure.md](./feature-structure.md).

How to organize `lib/` modules that back schema-driven forms (`ContentFormDef`,
campaign settings, homebrew rules). UI layer detail lives in
[packages/ui/docs/forms.md](../../../packages/ui/docs/forms.md).

## File suffixes

| Suffix             | Responsibility                                                                                  |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `*-form-def.ts`    | **`ContentFormDef` only** — one per content type (`class-form-def`, `species-form-def`)         |
| `*-form-fields.ts` | Zod schemas, `FormItem[]`, field/section builders, list-row display helpers tied to form config |
| `*-form-values.ts` | Entity ↔ form mapping, API input fragments, create/edit defaults                                |
| `*-form-labels.ts` | Enum/display labels and UI copy strings (when not from `@rpg/contracts`)                        |
| `*-form.ts`        | Thin compose layer (optional; re-exports + wiring)                                              |
| `*-constants.ts`   | Field names, sentinels, mode tuples — not display text                                          |

Campaign settings follow the same suffixes under `features/campaign/lib/` (e.g.
`campaign-profile-form-fields.ts`, `mechanics-form-values.ts`).

### Form projection modules

When the persisted contracts shape is correct but too granular for authoring UX,
add a dedicated projection module (e.g. `location-authoring-type.ts`) that:

- Composes ids from contracts arrays — never a hand-typed parallel taxonomy
- Maps bidirectionally at `*-form-values.ts` boundaries only
- Exports visibility/sync helpers consumed by `*-form-fields.ts` and `*-form-sync.ts`
- Never appears in API payloads, persisted drafts outside the form, or hierarchy logic

Reference: locations Location type projection —
[locations-building-classification.md](./locations-building-classification.md#authoring-flow).

### ContentFormDef → ContentFormHost projection

When a `ContentFormDef` is wired directly to
[`ContentFormHost`](../src/features/content/lib/forms/shells/host/content-form-host.tsx)
(modals, drawers, nested create flows), use
[`resolveContentFormHostConfig`](../src/features/content/lib/forms/shells/host/content-form-host-projection.ts)
for def-owned props — do not hand-pick subsets of `schema`, `fields`, `valueSyncs`, or
`defaultValues`.

Page/edit shells (`ContentCreateShell`, `ContentEditShell`) route through
[`ContentFormLayout`](../src/features/content/lib/forms/shells/layout/content-form-shell-layout.tsx),
which resolves `valueSyncs` via
[`resolveContentFormValueSyncs`](../src/features/content/lib/forms/shells/host/content-form-host-projection.ts)
only. Do not call `resolveContentFormHostConfig` there — the Host-specific helper is for
`ContentFormHost` adapters.

**Caller-owned (stay outside the projection):** `header`, preset/authoring bridges, submit
handlers, campaign-access chrome, leave guard, and other workflow/layout props passed
alongside the spread.

**Shallow `defaultValues` merge:** `{ ...def.createDefaultValues, ...options.defaultValues }`.
Caller overrides replace top-level keys entirely — no deep merge.

## Form value lifecycle

Shared rules for roll, damage, distance, duration, and selection fields across content forms. Authoritative plan: [.cursor/plans/form_value_lifecycle_e66a19b8.plan.md](../../../.cursor/plans/form_value_lifecycle_e66a19b8.plan.md). Creature trait adoption: [.cursor/plans/configurable_creature_traits_a7b3ff89.plan.md](../../../.cursor/plans/configurable_creature_traits_a7b3ff89.plan.md) § Cross-plan authority.

| Concern                                          | Owner                                                                                                                                                          |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Roll outcomes (`empty` / `partial` / `complete`) | `@rpg/contracts` `parseAuthoringRoll`; dashboard `persistAuthoringRollDraft` / `normalizeRollFormValue`                                                        |
| Preview prepare                                  | Monster actions: `normalizeMonsterFormValues`; traits: `prepareMonsterTraitDraftRow`                                                                           |
| Load hydration                                   | `*-form-values.ts` boundaries; traits: `hydrateMonsterTraitFormRow` (templates: missing `config`; presets: `creatureTraitPresetRowNeedsDefaultHydration` only) |
| Roll UI storage                                  | `@rpg/ui` `RollValueFieldRenderer` + `applyRollValueFieldPatch` (count edit commits `defaultFaces` when faces absent)                                          |

Do not add consumer-specific hydration or preview-normalization for fields that already use the shared configs above.

### Structured trait and monster save mechanics

Monster **save actions**, configurable **trait presets** (for example Death Burst), and **content traits** with `kind: 'save'` share one composer. Do not duplicate field lists or hard-code `resolution` paths — derive anatomy from `deriveEnvelopeSaveAuthoringBinding` (`@rpg/contracts`).

| Piece                                        | Owner                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Top-level composer                           | `composeEnvelopeSaveAuthoringFields` in `lib/forms/mechanics/save-authoring/compose-envelope-save-authoring-fields.tsx` — order: save configuration → targeting → failed subsection → success subsection → optional failure-or-success; `rowScopePrefix` is row scope only (not field root)                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Binding + paths                              | `deriveEnvelopeSaveAuthoringBinding` / `envelopeSaveAuthoringPaths` — field root is always `resolution`; pass `rowScopePrefix` only for row scope (`actions.0`, `traits.2`, or `''` when the Form walker supplies row prefix). Qualify mutate/watch paths with `qualifyEnvelopeSaveAuthoringRowPath`. Never use `fieldRoot` or `resolution` as row scope. Outcome effect builders require binding-derived `listPath`, `libraryPath`, `outcomesPath`, and `successEffectsPath`.                                                                                                                                                                                                                                |
| Save targeting + area                        | `structuredSaveTargetingFields({ ctx, binding, headingScale? })` in `lib/forms/mechanics/save-authoring/structured-save-targeting-fields` — pass `monsterSaveTargetingBinding({ familyId })` for monster save actions (Breath Weapon and other area-from-self families resolve through the binding’s `areaMode`) or `deathBurstResolutionTargetingBinding()` for Death Burst trait presets, both from `@rpg/contracts/content`; species and other envelope hosts use `deriveEnvelopeSaveAuthoringBinding`. Copy in `structured-save-targeting-copy`. Import `areaGeometryFormFields`, `resolutionTargetAuthoringFields`, and `resolutionOccupantRequirementsFields` only through the composer allowlist test. |
| Area on the save (`areaOfEffect`)            | `area-geometry-form-fields` via targeting helper above                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Resolution target inline sentence            | `resolutionTargetAuthoringFields` — count/kind options from contracts sentence forms (`resolutionTargetCountInlineSelectOptions`, `getResolutionTargetKindNoun`, count-kind `getTermSentenceForm`); leaf **Target** label is sr-only when a parent **Targeting** section supplies context; `sentenceStyle` is structural only (touch/reach/distance)                                                                                                                                                                                                                                                                                                                                                          |
| Failed-save body (first tier + repeat tiers) | `structuredFailedSaveSubsectionFields` in `lib/forms/mechanics/save-authoring/repeat-save-authoring-fields` (single compose path for monster save + Death Burst + trait save)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Repeat save copy                             | `repeat-save-authoring-copy` (`REPEAT_SAVE_*` add/remove labels)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Repeat save controls                         | `mechanics/save-authoring/slots/repeat-save-controls.tsx` (`RepeatSaveAddControl` / `RepeatSaveRemoveControl` on add slot + second-failure `heading.action`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Shared failure-or-success outcome            | `failureOrSuccessSaveAuthoringFields` → add slot + `FieldGroup` subsection slot (`shared-outcome-*`); copy in `failed-or-success-save-authoring-copy`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Trait preset wiring                          | `lib/creature-traits/trait-preset-save-authoring-fields.tsx`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Freeform trait `kind: 'save'`                | `lib/creature-traits/trait-save-authoring-fields.tsx`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Monster action wiring                        | `monsters/lib/actions/detail-fields/save-authoring.tsx`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

Shared mechanics must not import `MonsterFormValues` — eligibility and preview context stay in host wrappers. Spell resolution composer adoption of the same bundle remains deferred; spells keep their resolution-specific form tree until that migration is scheduled.

Organization familiar starting points (`organization-form-projection.ts`):

- Runtime model: [`organizations-classification.md`](./organizations-classification.md)
- Create uses draft-only `startingPointId` plus `OrganizationStartingPointField` (slot) for
  summary/change/remove UX. `buildOrganizationFormValueSyncs` materializes domain / form /
  functions / practices / class affinities / `members.titles`; the id is **not** persisted.
- Edit exposes `OrganizationEditFamiliarTypeField` from the **Organization profile**
  legend action. The temporary picker replaces profile values plus class affinities,
  never membership titles, and closes after cancel or successful apply.
- Full create, Quick Create Optional details, and edit surface the same editable **Membership titles**
  group (`OrganizationEditMembershipTitlesField` → `OrganizationMembershipTitlesEditor`) between member
  affinities and description — catalog from form `members.titles` (min one row), canonical sort in
  read-only summaries. `OrganizationMembershipTitlesRegistration` keeps `members.titles` registered
  with `shouldUnregister: false` so Quick Create optional disclosure does not drop the catalog.
- Optional **Form** uses shared `select` `clearable` (accessible name `Clear Form`).
- **Functions** — multi **`chips`** with outline chrome and hint
  _What this organization broadly does._ Options from `ORGANIZATION_FUNCTION_IDS`.
- **Practices** — multi **`combobox`** with classification-entry `aliases` and
  `searchTerms` projected onto option `searchTerms` (picker search), hint
  _Distinctive trades, methods, or operational specialties._, and placeholder
  from `vocabularyTermFieldCopy(ORGANIZATION_PRACTICE_TERM, { multiple: true })`.
  UI-only Practice families live in `@rpg/contracts`
  `ORGANIZATION_PRACTICE_PRESENTATION_FAMILY_BY_ID` (not persisted, not eligibility rules).
  The Practice combobox stays flat and search-first at ~58 options — families are metadata only.
- `buildOrganizationFormValueSyncs` applies a preset once, clears
  `authoringPresetId`, writes both `functions` and `practices`, and **never** seeds
  `name`. Authors keep the real name.
- Every preset also defines required `recommendedPractices` in contracts — authoring
  guidance only, never auto-applied or persisted. Curate each preset with
  **apply** (goes in `practices`), **recommend** (ordered `recommendedPractices`),
  or **omit** (neither). `practices ∩ recommendedPractices` must stay empty.
- Create flows mount `OrganizationAuthoringFormShell` plus
  `OrganizationAuthoringPresetBridge` inside the `<Form>`. The bridge reacts only to
  positive `authoringPresetId` selections; the sync-driven clear after apply is a
  no-op so recommendations survive for the session. `clearPracticeRecommendations()`
  is for explicit custom-start resets only.
- The Practices combobox `resolveFilteredOptions` reads
  `ctx.organizationPracticeRecommendationIds` (or an explicit `recommendedPracticeIds`
  option for embedded composers). Empty query: selected values, then recommended ids in
  preset order, then registry tail. Typed query: `rankOptionsByQuery` only
  (recommendation-neutral).
- Reused unchanged under the embedded building-org composer prefix
  (`operatorOrganization.*`).
- **Coverage regression (test-only):** the frozen 150-row corpus fixture
  ([`organization-preset-coverage.fixture.ts`](../src/features/content/organizations/lib/presets/fixtures/organization-preset-coverage.fixture.ts))
  locks intentional discovery outcomes when presets or `discoveryTerms` change.
  `undiscoverable` must stay zero. `weak` / `no_start` rows are diagnostic
  signals — not debt to zero out, and not an ongoing mandate to raise coverage %.
  Update fixture rows deliberately when the picker changes on purpose.
- **Discovery ownership (test-only):**
  [`organization-preset-discovery-ownership.test.ts`](../src/features/content/organizations/lib/presets/organization-preset-discovery-ownership.test.ts)
  mirrors the contracts guard that a live preset label must not appear verbatim in another
  preset’s `discoveryTerms`, and locks breadth-v1 label collisions (Navy ≠ Army, etc.).
- **Semantic flows (test-only):**
  [`organization-semantic-flows.test.ts`](../src/features/content/organizations/lib/presets/organization-semantic-flows.test.ts)
  promotes durable search/projection cases only — not the 272-row breadth worksheet.

## Validation

Table-level domain rules (contiguous level ranges, cross-row overlap, campaign
cap coverage) belong in the **parent** schema's `superRefine` — e.g.
`configRulesSuperRefine` calling `refineLevelRangeTable` from `@rpg/contracts`.
Do not duplicate those checks on row schemas or in `FormItem` config.

Row schemas keep only field-local refines (bonus-gold operator, required
sub-fields).

### Content form option purpose selectors

`useContentFormOptions` builds one **visible** catalog per content type. Pickers derive
eligibility at the call site — do not assemble parallel filtered arrays:

- **`forReference()`** — definition and world-graph relationships (location parent,
  org↔location links, spell/class refs, grants, rich-text links)
- **`forCampaignUse()`** — campaign-use metadata (org member class/species affinity new
  chips): published + campaign available; **`visibilityMode` is not applied** — a manager
  may configure a `dm_only` affinity valid for NPC guidance
- **`forPlay(playActor)`** — playable catalog rows for a play actor (visibility applied).
  **Not sufficient alone for Species new-selection pickers** — builder and Quick NPC must
  use `resolvePlayableBuilderContent(context).species`, which also applies
  `creatureTypePolicy`. Member-picker **recommendations** use the same NPC playable set;
  the candidate list itself does not.

Organization member affinity helpers intersect persisted ids with eligible rows supplied by
the caller — they must **not** import Species creature-type authoring policy or apply
`visibilityMode` themselves. See
[`campaign-access-enforcement.md`](../../../apps/api/docs/campaign-access-enforcement.md)
§ Organization member affinities vs Species authoring vs character play.

Persisted stale ids use `unionPersistedOptions` with caller-supplied `authorizedDisplay`.
See `apps/api/docs/campaign-access-enforcement.md` (preserve id vs disclose label).

World-graph hooks that fetch full list queries must pass rows through
`filterReferenceableCatalogRows` (or equivalent purpose selector) before exposing picker
candidates. Create-and-link flows that **author a new draft record** remain allowed;
selecting an **existing** draft dependency is not.

### Draft form schemas and select fields

Dashboard draft form schemas (`*DraftFormSchema`, `draftSchema` on
`ContentFormDef`) run through the same RHF + Zod resolver as publish. **`select`**
and single **`chips`** controls seed unselected values as `''` (see
`fieldDefaultValue` in `@rpg/ui/form`). Optional single **`combobox`** controls
seed `undefined` instead — still use `draftOptionalSelect` when the field is
optional. Plain `someVocabSchema.optional()` still validates the `''` sentinel
against the enum and blocks Save Draft.

Use **`draftOptionalSelect(schema)`** from
[`lib/forms/validation/draft-form-schema-helpers.ts`](../src/features/content/lib/forms/validation/draft-form-schema-helpers.ts)
for every optional closed-vocab field on draft paths — including nested `unit`
keys inside optional `inputSelect` / `inputUnit` objects.

```ts
import { draftOptionalSelect } from '../../lib/forms/validation/draft-form-schema-helpers'

export const armorEquipmentDraftFormSchema = z.object({
  armorCategory: draftOptionalSelect(armorCategorySchema),
  material: draftOptionalSelect(armorMaterialSchema),
})
```

Regression tests should parse realistic form payloads with `''` sentinels, not
only omit keys. Publish schemas keep required enums unchanged; strip empty values
in `*-form-values.ts` `toInput` when building API payloads.

See also [validation-messages.md § Draft vs publish](../../../packages/contracts/docs/validation-messages.md#draft-vs-publish-contract-families).

### Numeric selects and contract number fields

All `select` and single `chips` option values are **strings** in React Hook Form
(see `fieldDefaultValue` in `@rpg/ui/form`). Numeric or numeric-enum contract
fields bound to those controls must coerce at the **dashboard form schema** layer
with `formSelectNumberSchema(contractNumberSchema)` from
[`draft-form-schema-helpers.ts`](../src/features/content/lib/forms/validation/draft-form-schema-helpers.ts)
— not only in `*-form-values.ts` / `toInput`. Prefer piping into the canonical
contracts array/object schema (for example
`z.array(formRowSchema).pipe(organizationMembershipTitlesSchema)`) instead of
`.transform(() => canonical.parse())`.

Use `formSelectNumberSchema` rather than `z.coerce.number()` when the control can
be empty: `z.coerce.number()` turns `''` into `0`. Optional numeric selects on
draft paths can compose `draftOptionalSelect` with the same preprocess when needed.

Submit-path row normalizers may still convert valid numeric strings to numbers for
API parse, but must not default invalid input to a fallback rank or enum value.

Regression coverage: `draft-form-schema-helpers.test.ts` (`formSelectNumberSchema`)
and `numeric-select-form-schema.lib.ts` (differential sweep in
`content-form-validation.test.ts`). UI stays string-emitting — see
[`packages/ui/docs/forms.md`](../../../packages/ui/docs/forms.md).

**Form-only switches over a generic stored map (armor ability minimums):** armor
stores `abilityScoreRequirements` (`{ str: 15 }`). The form shows a
`Minimum Strength requirement` switch (`hasMinimumStrengthRequirement`, never persisted) as a
`dependent` controller over the `abilityScoreRequirements.str` number field. Both come from
`minimumAbilityScoreRequirementField({ ability, switchName })` in `armor-form-fields.ts`, and the
schema fields are shared from `armor-ability-score-requirements-form.ts`.
`armor-form-values.ts` derives the switch from the stored map on load. On submit it drops
`str` when the switch is off and omits the map when it is empty. To author another ability,
add another switch and field pair from the same helper. No schema change is needed.

**Draft vs publish presentation (content forms with preview):** Save draft uses the
generic FormUi `hasAttemptedSubmit` for persist-unsafe field errors only. Publish
uses content-form `hasAttemptedPublish` plus live publish-schema issues for tab
badges, field overlay, and preview-rail **Needs attention**. Save draft never sets
`hasAttemptedPublish`.

### Validation messages

Three tiers — see
[packages/contracts/docs/validation-messages.md](../../../packages/contracts/docs/validation-messages.md):

- **Global defaults** come for free: leave schemas message-free
  (`z.number().min(1)`) and the form resolver formats the issue with the
  field's `label` (`Level must be at least 1.`).
- **Shared domain rules** use contracts catalogs (`levelValidationMessages`,
  `xpProgressionValidationMessages`) so form and API copy stay aligned.
- **Form-specific rules** define a `<scope>ValidationMessages` catalog with
  `defineMessage` from `@rpg/contracts` next to the form schema (e.g.
  `startingWealthValidationMessages` in `starting-wealth-form-fields.ts`) —
  never inline message literals, and assert tests through the catalog.

### Field copy (placeholders, hints, validation)

Purpose-level placement (heading vs hint vs `derivedMeta` vs `display`) →
[semantic-copy.md](../../../../packages/ui/docs/forms/semantic-copy.md).

Routine choice-field copy is generated by `@rpg/ui/form` from field semantics —
do not hand-author generic `Choose…` / `Select…` placeholders or constraint hints
when the field config already declares `min` / `max` / `required`.

- **Choice vs add** — `closedPlaceholderIntent` describes interaction, not chip/card
  presentation. **Choice** fields own their selected value or collection (default).
  **Add** rows append to a separate list and usually reset after selection — set
  `closedPlaceholderIntent: 'add'` with explicit `noun`. Do not infer add intent from
  `multiple`, label wording, or `+` placeholder prefixes.
- **Placeholders** — omit on `select` / `combobox` choice fields; the renderer
  defaults to Choose vocabulary from `noun` when set, otherwise `nounFromLabel(label)`.
  For add-to-collection combobox triggers, set `closedPlaceholderIntent: 'add'` and
  explicit `noun` (search copy uses the same noun — never the action label). Use
  explicit `placeholder` only for documented exceptions (`—`, domain examples).
- **Grant-set item comboboxes** — keep contextual `itemsLabel` (for example
  `Weapon choices`) but set `itemsNoun` / factory defaults so closed copy uses domain
  nouns (`Choose weapons…`, not `Choose weapon choices…`). Weapon/armor grant-set
  factories default proficiency-domain nouns when `itemsNoun` is omitted.
- **Noun helpers** — `nounFromTerm` (vocabulary factories), `nounFromContentType`
  (catalog pickers), domain nouns such as `proficiencyDomainFieldNoun`. Add actions
  outside forms may use `formatAddContentTypeLabel` / `getProficiencyGrantCompactAddLabel`.
- **Constraint hints** — omit when `min` / `max` on multi-select `chips` /
  `combobox` fully describe the rule; add `noun: { singular, plural }` when the
  visible `label` is not grammatical alone (`Armor` → `piece of armor`).
- **Validation** — keep Zod schemas message-free; tier-1 copy comes from
  `fieldValidationMessages` via the field error map. Reuse
  `fieldValidationMessages` / `grantFieldRequiredSelectMessage` in `.refine`
  hooks instead of literal strings.
- **Drift guard** — `field-copy-drift-guard.test.ts` fails on redundant `Choose…`
  placeholders, `+ Add…` closed-placeholder bypasses on comboboxes, and action labels
  wired as search copy; scans form config modules, monster form slots, and Quick NPC
  combobox modules.

### Validation verification (Phase 4)

Co-located `*-form-validation.test.ts` modules (or the shared
`content-form-validation.test.ts` sweep) import `@rpg/ui/form/test-utils` and
assert:

1. **Field paths registered** — `assertFieldPathsRegistered(fields)`
2. **Schema coverage** — `assertRegistryCoverage(schema, fields)` with
   `exemptPaths` for derived `slug`, slot-tab prefixes, and grant-union explosion
3. **No Zod defaults on invalid submit** —
   `assertInvalidSubmitUsesRefinedMessages(schema, fields, { invalidValue })`

Dashboard forms: `apps/dashboard/src/lib/form-validation/dashboard-form-validation.test.ts`.
Content catalog: `apps/dashboard/src/features/content/lib/forms/validation/content-form-validation.test.ts`.
Public auth: `apps/public/src/features/auth/lib/auth-form-validation.test.ts`.

Out-of-scope deferrals (non-form schemas, future i18n/API seams)
→ [validation-messages.md](../../../../packages/contracts/docs/validation-messages.md#deferred-gap-list).

### TabbedForm header-only tabs

Header-only tabs (`fields: []` + `header` master-detail editors) must wire validation
for tab badges, footer summary, and tier-1 message copy:

- **`errorPaths`** — RHF root paths owned by the tab (tab badges + footer summary).
  See [forms.md § errorPaths](../../../packages/ui/docs/forms.md#errorpaths-for-header-only-tabs).
- **`resolverFields`** — matching `FormItem` configs with full RHF paths (not
  rendered). See
  [forms.md § resolverFields](../../../packages/ui/docs/forms.md#resolverfields-for-validation-message-copy).

**Pairing rule:** declare both on every header-only tab that edits embedded form
paths. `errorPaths` drives tab UX; `resolverFields` drives validation message copy.

**Dashboard helpers** (`tabbed-form-resolver-fields.ts`):

- `embeddedMasterDetailTabValidation({ path, legend, fields })` — returns paired
  `errorPaths` + `resolverFields` for a single embedded array (copy/paste onto the tab).
- `prefixFormItems(items, prefix)` — prefix scalar/nested resolver fields (e.g.
  `heritage.name`).
- `embeddedArrayResolverField(name, legend, { itemFields } | { resolveItemFields })` —
  resolver-only array config. Prefer `item.resolveFields` on the array item for master-detail
  rows (`monster-master-detail-validation-fields.ts`) instead of a parallel stub field tree.

**Reference implementations:** `buildSpeciesTabs` and `buildClassTabs` in
`species-form-fields.ts` / `class-form-fields.ts`. Section icons come from
`registry/content-form-tab-icons.ts` (`TabbedFormTab.leadingIcon`). Non-form chrome tabs (e.g. class
subclasses management) set `skipHeaderOnlyValidationWiring: true`.

**Pilot cutover (tabbed catalog forms):** monsters, classes, species, spells, and equipment
routes commit through `useContentFormSubmit` with `FormValidationProducerProvider` on create/edit
shells. Embedded master-detail tabs (class **Features**, monster actions/traits, species traits)
declare validation via `embeddedMasterDetailTabValidation`; row copy and badges use
`useContentFormPresentationIssues` / `useMasterDetailRowValidation`, not `useFormValidationPresentation`.
Registry drift for tab prefix ownership: `content-form-tab-ownership.test.ts`. Class features at
the production commit boundary: `class-edit-features-pipeline.integration.test.tsx`.

**Tests:** `assertHeaderOnlyTabsHaveValidationWiring(tabs)` in
`tabbed-form-validation-test-utils.ts` — used by `content-form-tab-ownership.test.ts`
and co-located form tests.

**Hoisted name ownership:** `ContentSchemaFormShell` augments the first tab with
`errorPaths: ['name']` and the def's `nameField` in `resolverFields` via
`augmentTabsWithHoistedName` — feature `buildTabs` helpers should not repeat this.

**Registry drift guards** (`content-form-tab-ownership.test.ts`):

1. Every publish-schema top-level key is owned by a tab prefix (plus automated name).
2. `draftSchema.safeParse({ ...createDefaultValues, name: 'X' })` succeeds for every def.
3. Header-only tab wiring is asserted for species, classes, and spells.

Level-range tier arrays use `buildLevelRangeTiersArrayField` with
`arrayPattern: { kind: 'levelRange' }`. Cross-row select filtering uses
`minLevelSelectable` / `maxLevelSelectable`; edits cascade via
`applyLevelRangeMaxChange` / `applyLevelRangeMinChange` in the `@rpg/ui`
level-range renderer when that pattern is set.

## Layout

**Flat prefixes** — default for content catalog subdomains:

```text
species/lib/species-trait-form-fields.ts
species/lib/species-trait-form-values.ts
species/lib/species-heritage-form-fields.ts
```

**Subfolders** — when a concern has **3+ related files**:

```text
classes/lib/character-creation/class-starting-equipment-form-*.ts
classes/lib/subclasses/subclass-form-*.ts
campaign/lib/rules/character-configuration/character-configuration-form-*.ts
```

**Parent `content/lib/forms/`** uses the same subfolder rule at infrastructure
scale (`registry/`, `validation/`, `fields/resolution/`, `mechanics/{effects,save-authoring}/`,
`shells/{layout,create,edit,host,submit,pipeline,session}/`, `grants/{equipment,proficiency}/`). Flat prefixes above apply to **per-type**
sub-area `lib/`, not parent form infra. Map →
[`forms/README.md`](../src/features/content/lib/forms/README.md).

## When to split

Split a module when it mixes **two or more** of: fields, values, labels.

| Signal                                                        | Action                                                       |
| ------------------------------------------------------------- | ------------------------------------------------------------ |
| `-form-def.ts` > ~300 lines                                   | Extract `-form-fields.ts` + `-form-values.ts`; keep def thin |
| Submodule uses `-form-def` suffix but is not a registry entry | Rename to `-form-fields` / `-form-values`                    |
| Enum labels or button copy in a fields file                   | Move to `-form-labels.ts`                                    |
| Sparse feature (≤6 lib files)                                 | Stay flat; split files, not folders                          |

Defer subfolders until a concern outgrows flat prefixes.

## Worked examples

| Feature                  | Reference                                                                                      |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| Content — classes        | [`content/classes/README.md`](../src/features/content/classes/README.md)                       |
| Content — species traits | `species-trait-form-fields.ts`, `species-trait-form-values.ts`, `species-trait-form-labels.ts` |
| Content — species hub    | `species-form-def.ts`, `species-form-fields.ts`, `species-form-values.ts`                      |
| Content — spells         | `spell-form-def.ts`, `spell-form-fields.ts`, `spell-form-values.ts`, `spell-form-labels.ts`    |
| Content — equipment hub  | `equipment-form-def.ts`, `equipment-form-fields.ts`, `equipment-form-values.ts`                |
| Campaign — mechanics     | `campaign/lib/rules/mechanics/mechanics-form-*.ts`                                             |

Route modules side-effect-import `*-form-def.ts` inside the route chunk — see
[code-splitting.md](./code-splitting.md).

## Content catalog inventory

Status of schema-driven form modules under `src/features/content/`. Refresh
this table when completing a form-lib alignment phase.

| Module / area            | Primary path                                                                                                                                                                                                                                                                                                                                             | Status  |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Classes (hub)            | `classes/lib/class-form-fields.ts` (schema + tabs); tab modules `class-basics-form-fields.ts`, `class-proficiencies-form-fields.ts`, `class-spellcasting-form-fields.ts`                                                                                                                                                                                 | aligned |
| Class features           | `classes/lib/class-feature-form-fields.ts`                                                                                                                                                                                                                                                                                                               | aligned |
| Class starting equipment | `classes/lib/character-creation/class-starting-equipment-form-*.ts`                                                                                                                                                                                                                                                                                      | aligned |
| Subclasses               | `classes/lib/subclasses/subclass-form-*.ts`                                                                                                                                                                                                                                                                                                              | aligned |
| Species traits           | `species/lib/species-trait-form-*.ts`                                                                                                                                                                                                                                                                                                                    | aligned |
| Species (hub)            | `species/lib/species-form-def.ts`, `species-form-fields.ts`, `species-form-values.ts`                                                                                                                                                                                                                                                                    | aligned |
| Species heritage         | `species/lib/species-heritage-form-*.ts`                                                                                                                                                                                                                                                                                                                 | aligned |
| Species rules            | `species/lib/species-rules-form-*.ts`                                                                                                                                                                                                                                                                                                                    | aligned |
| Spells                   | `spells/lib/spell-form-*.ts`                                                                                                                                                                                                                                                                                                                             | aligned |
| Spell resolution         | `spells/resolution/lib/form/*`, `resolution/docs/authoring.md` — see [effect-resolution base](../../../../packages/contracts/docs/effect-resolution/base.md)                                                                                                                                                                                             | aligned |
| Equipment (hub)          | `equipment/lib/equipment-form-def.ts`, `equipment-form-fields.ts`, `equipment-form-values.ts`                                                                                                                                                                                                                                                            | aligned |
| Equipment families       | `equipment/*/lib/*-form-fields.ts`, `*-form-values.ts`                                                                                                                                                                                                                                                                                                   | aligned |
| Feats                    | `feats/lib/feat-form-def.ts`, `feat-form-fields.ts`, `feat-form-values.ts`                                                                                                                                                                                                                                                                               | aligned |
| Skill proficiencies      | `skill-proficiencies/lib/skill-proficiency-form-def.ts`, `*-form-fields.ts`, `*-form-values.ts`                                                                                                                                                                                                                                                          | aligned |
| Campaign access          | `content/lib/campaign-access/` — see [campaign-access README](../src/features/content/lib/campaign-access/README.md) for unified save session, disclosure, and participant context                                                                                                                                                                       | aligned |
| Monsters (hub)           | `monsters/lib/form/monster-form-def.ts`, `monster-form-fields.tsx`, `monster-form-values.ts`; tab slices under `lib/{equipment/{loadout,catalog},actions,statistics,creature-details,traits,casting,creature-forms}/`; `lib/{read-model,advisories,presentation}/`; `actions/{sections,draft,list,claim-harness,save,spell,legendary,weapon,recharge,…}` | aligned |

### Form config first (no parallel layout paths)

**Rule:** Do not hand-build form section chrome (legends, disclosure headers, settings rows,
panel/outline stacks) in feature components when `FormItem[]` can express it. Use `@rpg/ui/form`
**`FormSectionHeader`** for standalone sections (`role="group"` + `id` for `aria-labelledby`).
Named arrays and groups use renderer-owned headers; optional **`headingScale`** on group/array config
changes presentation only (default array header scale is **`field`**). Standalone headers inherit
`rhythm`/`size` from the nearest **`FormSectionProvider`** (or schema `<Form>` context) — wrap
modals and one-off editors once at the composition boundary instead of threading
`resolveFormDensity` into every header. Slot `render()` bodies and custom section chrome consume
`useFormSectionRhythm()` and `useFieldPresentationSize()`; group and array legends read
boundary-written `FormSectionContext` (not separate legend `rhythm` / `size` props).

- **Fields** — `type` / `kind: 'slot'` entries in `*-form-fields.ts`; labels, hints, `info`,
  `labelPosition`, `separator`, and disabled state live in config.
- **Containers** — `kind: 'group' | 'row' | 'columns' | 'dependent'` with `chrome` for
  visual treatment and `disclosure` for compact settings sections (campaign access is
  the reference implementation). `kind: 'row'` is one shared field container for sibling
  leaves/slots. `kind: 'columns'` is layout-only (independent stacks at `md+`); each child
  stays a top-level chrome unit. Content identity on full routes uses `columns` with
  `widths: 'primary-detail'` so Name and Campaign availability stay side by side with
  independent field containers.
- **Persistence** — may stay in a section shell (`CampaignAvailabilityField`, create/edit
  shells) when it uses a separate API or RHF form — but the **rendered UI** must still flow
  through `FormProvider` + `FormItems` over the field builder.
- **Display** — `kind: 'display'` for read-only text, notices, and rules previews via
  `content` or `resolve.contentWhen` (see
  [containers.md#display-fields](../../../../packages/ui/docs/forms/containers.md#display-fields)).
- **Field visibility** — `visibility.dependsOn` paths are watched individually; `visibleWhen`
  receives a map keyed by those strings (`values['lair.enabled']`), not the nested RHF object
  (`values.lair?.enabled`). `group.name` (including optional-disclosure object groups) identifies
  the group's RHF object for disclosure/clear — it does **not** extend `namePrefix` for nested
  fields. At the form root, use fully qualified leaf `name`s and matching dotted `dependsOn` keys
  (for example `lair.experience.mode` → `values['lair.experience.mode']`). Item-relative
  `dependsOn` and short leaf names apply only when an ancestor already supplies `namePrefix`
  (array rows, defined-form rows). Parent-relative hops use `../` in `dependsOn` inside those
  scoped contexts. Decision tree and slot policy →
  [.cursor/rules/form-slots.mdc](../../../../.cursor/rules/form-slots.mdc).
- **Escape hatch** — `kind: 'slot'` only after `display`, `visibility`, `optionsResolve`, `hint.resolve`,
  `derivedMeta`, `valueSyncs`, `dependent`, `optionalDisclosure`, and standard composition
  cannot express the behavior (for example an availability preflight switch). Extend
  `@rpg/ui/form` when the same pattern appears twice. A confirm-gated multi-path write stays
  a feature controller plus `ConfirmDialog`; do not add a shared patch API for that case.
  Record the slot in
  [form-slot-register.md](./form-slot-register.md) and raise that identity in
  `src/test/form-slot-literal-baseline.json`. The ratchet allows an identity count to fall
  without an edit and rejects a new or renamed identity that skips the register.
  Monster entry paths, host-null slots, and baseline versus `registerSlotItem`
  uniqueness are defined in that register, not here. The monster folder map is
  [`monsters/README.md`](../src/features/content/monsters/README.md).

Detail: [packages/ui/docs/forms.md](../../../../packages/ui/docs/forms.md),
[packages/ui/docs/forms/containers.md](../../../../packages/ui/docs/forms/containers.md).

**Legacy rename:** equipment formerly used `*-form-input.ts`; target suffix is
`*-form-values.ts` (completed).

### System overlay identity layers (edit)

| Layer                  | Source                                                   | Role                                                                                           |
| ---------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| **Catalog seed**       | `@rpg/catalog` via API resolve                           | Immutable system body; overlay intent diffs against `normalizeOverlayBody` output              |
| **Baseline**           | Form values after load `reset`                           | Dirty detection + overlay reconciliation input; must match post-load tree (no schema defaults) |
| **Persisted identity** | API `seedRowIdsByPath` → `persistedIdentityRowIdsByPath` | Row ids that have been saved at least once (not provenance)                                    |
| **System origin**      | Captured on first load in `embeddedSystemOriginRowIds`   | Seed-originated row ids for delete-locking; never grows after first load                       |
| **Overlay revision**   | API `overlayRevision` on system entities                 | Optimistic concurrency (`expectedOverlayRevision` on PATCH)                                    |

List `overlayFailures` gate edit when a target cannot be resolved (`unresolved_overlay`).
API `overlayReadDiagnostics` are informational alerts on edit — see
[`forms/README.md`](../src/features/content/lib/forms/README.md#system-overlay-authoring).

### Shared infra (exceptions)

These modules support many content types but are **not** per-type form splits:

| Module                    | Path                                                                                                                                                                                                                                                                                                       |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ContentFormDef contract   | `content/lib/forms/registry/` — `content-form-registry.ts`, `content-form-key-helpers.ts`, `content-form-tab-icons.ts` (envelope/id helpers at the write boundary)                                                                                                                                         |
| Validation / resolver     | `content/lib/forms/validation/` — `draft-form-schema-helpers.ts`, `content-form-test-registry.ts`, `content-publish-validation.lib.ts`, `tabbed-form-resolver-fields.ts`, `tabbed-form-validation-test-utils.ts`, `content-form-validation.test.ts`                                                        |
| Identity field builders   | `content/lib/forms/fields/content-identity-form-fields.ts`                                                                                                                                                                                                                                                 |
| Economy field builders    | `content/lib/forms/fields/content-economy-form-fields.ts` (+ digit configs in `equipment/lib/`)                                                                                                                                                                                                            |
| Speed/mass field builders | `content/lib/forms/fields/content-speed-form-fields.ts`                                                                                                                                                                                                                                                    |
| Mechanics field builders  | `content/lib/forms/mechanics/effects/` — roll/damage/duration/limited-use; `mechanics/save-authoring/` — envelope saves, targeting, ability reference. Stay context-neutral: master-detail detail rails apply `MasterDetailDetailFormScope` for subsection legends, not `headingScale` on shared builders. |
| Resolution field builders | `content/lib/forms/fields/resolution/` — target sentence, requirements, area geometry                                                                                                                                                                                                                      |
| Grant row helpers         | `content/lib/forms/grants/` — union/core at root (`grant-form-schema.ts`, `grant-form-fields.ts`, `grant-template-registry.ts`, …); typed splits in `grants/equipment/` and `grants/proficiency/` (includes `tool-proficiency-pool-form-*`, `proficiency-equipment-link-cue.tsx`)                          |
| Campaign rules from ctx   | `content/lib/form-options/content-campaign-rules.ts`                                                                                                                                                                                                                                                       |
| Level select builders     | `content/lib/form-options/level-field-options.ts`                                                                                                                                                                                                                                                          |
| Create/edit shells        | `content/lib/forms/shells/` — `layout/`, `create/`, `edit/`, `host/`, `submit/` (+ `pipeline/` commit serialization), `session/`                                                                                                                                                                           |
| Preview rail glue         | `content/lib/forms/preview/` — `ContentFormDef.preview` contract, publish-readiness hook, rail/sheet/player hosts. Per-type projections live next to `*-form-def.ts` (Class: `classes/lib/class-preview-projection.ts`). Types without `preview` keep `PageShell width="narrow"`.                          |
| Cross-consumer projection | `content/lib/forms/organization-form-projection.ts` (root seam — sole shared projection today)                                                                                                                                                                                                             |

Grant row details and summaries resolve saved equipment and skill proficiency slugs from the effective campaign catalogs. Reference picker options govern new selections. Language, sense, damage-type, and resistance grant rows use the effective vocabulary for both detail and prose. Missing vocabulary references show unavailable copy in the row detail. Saved species heritage language grants use the same scoped labels as the species language affinities. Published species detail, authoring preview, and the character builder resolve saved heritage damage-type and resistance labels from the effective damage vocabulary. Standalone builds use the seed vocabulary. Saved heritage equipment and proficiency summaries read the equipment and skill catalogs for their surface. Equipment summaries use catalog outcomes for loading, unavailable, and missing references. They check the viewer’s expected ruleset and campaign scope before using catalog names. Species stat rows and saved heritage sense grants share the scoped sense formatter. Saved skill, weapon, tool, and armor proficiency summaries retain resolved names and report unavailable references separately. Repeated unavailable outcomes display once per summary.

### Grant participation

The persisted grant union drives the authoring projection and compact summary
maps. Each kind has an adapter or an explicit exclusion. The editor excludes
campaign language choices. Compact summaries count hidden choices as benefits
and omit their labels. Published grant-trait prose and character builder choice
sets classify grant kinds at their own boundaries. Feat-choice rows share one
draft category and count parser across write conversion, row details, and prose.

### Catalog reference labels

Class skill facts and species class policies resolve persisted slugs against the
scoped catalog. The species display can label an existing draft from the
visible catalog even when the picker excludes it. Missing references use
explicit unavailable copy.

### `ContentFormDef.preview`

Optional. When present, create/edit shells switch to `PageShell width="wide"` and an `xl` persistent PreviewRail (sheet + compact **Preview** trigger below that). Register `buildIdentity` and `buildSections` keyed so `buildSections` keys **exactly equal** `buildTabs` ids (`null` = explicit opt-out). Optional `PreviewResources` resolves async/domain data for `buildSections` (class: `ClassPreviewResourcesProvider` in `class-preview-resources.tsx`). Optional `renderPlayerPreview` supplies the player-facing modal — omit until the type has a player surface. Shared copy comes from `CONTENT_TYPE_TERMS`. Publish readiness uses `resolveContentPublishSchema` (the same helper as the Publish action). Class is the reference implementation (`class-preview-projection.ts`); types without `preview` keep `PageShell width="narrow"`.

### Create vs edit action state

Top-level content shells share `ContentFormFooter` (`content-form-footer.tsx`) wired through
`ContentFormLayout` and `useContentFormActionState`:

| Mode       | Footer                               | Submit enabled when                                                                                                                                                                                                                                                 | Success                                                                                                                                                                                                                                                  |
| ---------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Create** | `[Cancel]` `[Create {type}]`         | Always (click validates) — disabled only while `pending` or read-only                                                                                                                                                                                               | Navigate to `…/:id/edit` after POST; toast via `notifyContentCreated`                                                                                                                                                                                    |
| **Edit**   | `[Discard changes]` `[Save changes]` | Session baseline divergence (`useFormBodyUnsaved`) composed with `campaignAccess.isDirty`, subclass edits, and `saveWithoutDirty` via `useContentSaveSession` / `composeFormLeaveDirty` — disabled when clean, `pending`, read-only, or Armor Class rules are stale | Stay on edit route; reset baseline from `def.toFormValues(saved, { armorClassRules })` using the authoring snapshot; one toast from coordinated save session (`onSaved`) — access-only uses availability copy, body or combined uses `notifySaveSuccess` |

### Discard while save is in-flight

**Invariant:** While body or campaign-access persistence is pending, **Discard changes** stays
disabled. This is intentional product policy — coordination QA **X11** asserts it; do not file
it as a defect.

On edit shells that pass `useContentSaveSession` into `ContentFormFooter` as `actionState`,
`discardDisabled` is true whenever `anyPending` is true (`shell pending`, `campaignAccess.isPending`,
or RHF `isSubmitting`). `ContentEditDiscardButton` wires that flag directly. Coordinated `save()`
also returns immediately when `anyPending` or an in-flight save is already running, so discard
cannot race an outstanding persist through the footer.

**Leave guard:** `FormUnsavedChangesGuard` in `content-form-footer.tsx` shares the shell
`pending` signal. While `pending`, blocked in-app navigation does not open the unsaved-changes
discard dialog — `leaveLifecycleOnRouterBlocked` clears the blocker instead
(`form-leave-lifecycle.lib.ts`). Authors wait for Save to settle before discarding or confirming
leave.

**Verification:** `use-content-save-session.ts`; browser coordination matrix X11 in
`form-dirty-qa-coordination-matrix.browser.test.ts` (`FORM_DIRTY_QA_IDS=X11`). See the [browser QA guide](forms/form-dirty-qa.md) for setup.

Create handoff URL: `resolveContentPostCreateEditHref` in `content-form-navigation.ts`.
Submit/error wiring: **`useContentFormSubmit`** for ContentFormDef create/edit page shells
(`ContentCreateShell`, `ContentEditShell`), create modals, and `ContentFormHost` adapters.
Adopted tabbed/flat dashboard saves outside `ContentFormDef` use `useRunnerFormSubmit` (`@/lib/runner-form-submit.lib`) on `runContentFormCommitAttempt` with producer sessions. Public login/signup use `useAuthFormSubmit` (`apps/public/.../use-auth-form-submit.client.ts`). Campaign create calls `validateCampaignCreateValues` before dispatch. The nested **subclass editor** owns an isolated `FormUiProvider` + `useRunnerFormSubmit` session; the class Subclasses tab stays exempt from parent tab ownership (`content-form-tab-ownership.test.ts`). **`useAdoptedFormSubmit`** remains only on quick NPC (`FORM_VALIDATION_ADOPTION_ALLOWLIST`). RHF paint for content issues goes through `applyCanonicalFormIssuesToRhf`. Overview: [form-validation-lifecycle.md](../../../packages/ui/docs/form-validation-lifecycle.md).

### Validation ownership guards

Scanner: `form-validation-enforcement.lib.ts` + `form-validation-enforcement.test.ts`.

**Roots** (production `*.ts` / `*.tsx`, excluding tests and stories):

- `apps/dashboard/src/features/content`
- `apps/dashboard/src/features/campaign`
- `apps/dashboard/src/features/character/npc`
- `apps/public/src/features/auth`

**Blocked patterns** unless the file is on the rule-allowlist map, adoption allowlist, or pipeline-adapter list: `useSubmitHandler`, `useAdoptedFormSubmit`, `applyValidationIssuesToForm`, `paintValidationIssuesOnForm`, `applyContentPublishValidation`, `prepareFormIssues`, direct `useFormValidationPresentation`.

**Explicit pipeline adapters** (scanned in addition to roots): `content-form-submit.ts`, `apps/dashboard/src/lib/runner-form-submit.lib.ts`, `apps/public/src/features/auth/lib/use-auth-form-submit.client.ts` — only `useSubmitHandler` is allowed on those three files.

**Per-rule allowances** (not whole-file skip): `FORM_VALIDATION_RULE_ALLOWED_BY_FILE` in `form-validation-enforcement.lib.ts` for publish/presentation/RHF seams documented in [form-validation-lifecycle.md](../../../packages/ui/docs/form-validation-lifecycle.md).

**Drift tests:** `content-form-submit-drift.test.ts`, `campaign-form-validation-adoption.test.ts`, `auth-form-adoption.test.ts`.

`FORM_VALIDATION_ADOPTION_ALLOWLIST` names deferred families only (today: quick NPC with a named cutover milestone—not an empty placeholder list). Adopted family list: `form-validation-adopted-families.ts`. Family guard: `form-validation-family-adoption.guard.test.ts`.

**Phase 8 barrel contract:** `applyValidationIssuesToForm` and `paintValidationIssuesOnForm` are not exported from `@rpg/ui/form` (retired). `prepareFormIssues` and `flattenFormIssues` remain on the UI barrel for invalid-submit navigation and grant characterization tests; adopted production trees in the enforcement roots must not import them. Invalid-submit focus/navigation uses shared `@rpg/ui/form` helpers (`navigateInvalidSubmit`, `performInvalidSubmitFocus`, tabbed invalid-submit shell)—not the removed `focusFormPath` dashboard helper.

**Pilot commit pipeline (create/edit shells):** one prepare-once write via
`prepareSerializedContentFormWrite`, then `runContentFormCommitAttempt` (publish/draft commit
validation → optional write schema → `persist`). Do not call `serializeContentFormInput` or
`resolveContentFormSchema(..., 'publish').parse()` in feature submit handlers. Edit persistence goes
through `persistContentEditUpdate` after the pipeline returns the prepared payload.

#### `useContentFormSubmit` (ContentFormDef create)

Create surfaces that use `ContentFormDef` (`ContentFormHost`, create modals, future drawers) must
route publish/create submit through `useContentFormSubmit` in
[`content-form-submit.ts`](../src/features/content/lib/forms/shells/submit/content-form-submit.ts) (commit pipeline: [`shells/submit/pipeline/`](../src/features/content/lib/forms/shells/submit/pipeline/)).
Do **not** call `resolveContentFormSchema(..., 'publish').parse()` in feature submit handlers.

The hook runs: RHF resolver (already on the form) → `runContentFormCommitPipeline` (commit schema,
optional write schema / `prepareWrite`) → canonical issue ingestion + RHF paint on validation block
→ feature-owned `persist` with the prepared payload. Commit-invalid failures throw
`ContentFormSubmitValidationFailed` without `formError`; structured API validation failures paint
field errors and ingest the `api` producer slot; other persist failures set `formError` and reject.
Success chrome (trusted close, navigate) runs only after a resolved submit.

Render the returned `ProducerBoundary` around form fields (and `ProducerStampBridge` only when a
second submit hook shares the same form without mounting its own boundary).
Feature-owned tab mapping uses `invalidPresentation.resolveViewForPath` / `activateView` — shared code
never hard-codes tab ids.

**Unsaved authority.** RHF `isDirty` / `dirtyFields` are not the edit footer or leave-guard
signal. `useFormBodyUnsaved` compares the participating document to the session baseline
(`areFormValuesEqual`). `useContentSaveSession` and `FormUnsavedChangesGuard` compose that with
campaign access (`campaignAccess.isDirty`), subclass draft edits, and armor-class `saveWithoutDirty`.
Hydration republish, structural repair, and idempotent value sync must not flip unsaved when values
still match baseline. After a successful edit save, always
`form.reset(def.toFormValues(saved, ctx))` (not the pre-save client payload) so the session baseline
matches server normalization.

Validation **display** stays progressive (`mode` default `onSubmit`): standard fields show error
text after touch/blur/change (per-field `trigger`) or after a failed Save/Publish expands the
presentation session. **`useContentSaveSession`** calls **`resetValidationPresentation()`** after
confirmed body save and on discard; preview-rail silent publish parse is unchanged. Invalid
Create/Save clicks run RHF validation, show eligible errors, and navigate/focus the first invalid
field or tab. Optional `validateSilently` / `useSilentFormValidity` may drive secondary UI (e.g.
"Ready to create") — not the primary submit gate.

**Quick NPC:** authoring uses `useAdoptedFormSubmit` with domain libs (`TabbedForm`, build-context
projection, tabbed submit labels) — not `useContentFormSubmit`. Nested picker handoff lifecycle is owned by
`useRelationshipPickerNestedCreate` and `invokeOnContentCreated` reject semantics (see
[create-flow.md](./create-flow.md#oncontentcreated-handoff) and
[cross-content-relationship-ui.md](./cross-content-relationship-ui.md#relationship-picker-nested-create)).

Feat- and species-specific helpers (not cross-type shared infra):

| Module             | Path                                                                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Requirement editor | `feats/lib/requirement-editor-form-schema.ts`, `-values.ts`, `-form.ts` (+ `-constants.ts`); UI in `feats/components/requirement-editor.tsx` |
| Creature type opts | `species/lib/creature-type-field-options.ts`                                                                                                 |

## Authored grant groups

Class and subclass features, species traits and heritage options, and custom
monster traits bind grant controls directly to `grantGroups[].grants[]`.
The grant row's `kind` and `id` come from acquisition. The default group has
no `unlock`. An explicit unlock is absolute and can equal its owning feature
level. Moving a grant keeps its ID and payload, duplicating a grant creates a
new ID, and duplicating the containing trait or feature keeps the relative
grant IDs.
