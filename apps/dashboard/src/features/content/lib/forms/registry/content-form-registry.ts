import type { FieldValues } from 'react-hook-form'
import type { ZodType } from 'zod'
import type { PrepareSerializedContentFormWriteInput } from '../shells/submit/pipeline/prepare-serialized-content-form-write.lib'
import type { ContentPreparedWrite } from '../shells/submit/pipeline/content-prepared-write.types'
import type { FormItem, FormValueSync, TabbedFormTab } from '@rpg/ui/form'

import type {
  ArmorClassRules,
  ContentMediaDomain,
  ContentTypeKey,
  CatalogLayer,
  ContentValidationIntent,
  SystemOverlayParticipantId,
  SystemRulesetId,
  Equipment,
  EquipmentKind,
  OrganizationPractice,
  SkillProficiency,
  Spell,
  WeaponCategory,
} from '@rpg/contracts'
import type { ResolvedCampaignRules, ResolvedSpellcastingProgressionConfig } from '@rpg/contracts'

import type {
  ConditionVocabulary,
  CreatureTypeVocabulary,
  CreatureFamilyVocabulary,
  DamageTypeVocabulary,
  LanguageVocabulary,
  SenseVocabulary,
  SizeVocabulary,
  SpellSchoolVocabulary,
  WeaponPropertyVocabulary,
} from '@/features/vocabulary'

import type { ContentListFullQueryResult } from '../../list/create-content-list'
import type { ContentListQueryResult } from '../../list/content-client'
import type { ContentFormOptionSets } from '../../form-options/content-form-options'
import type { ContentFormPreviewConfig } from '../preview/content-form-preview.types'
import type { ContentFormCustomizationConfig } from '../../customization/customization.types'

/**
 * Context passed to `buildFields` / `buildTabs`. Carries campaign-scoped catalog
 * options for combobox fields (weapons, equipment, spells, tools, magic-item base equipment).
 * valid in drift tests — combobox fields should fall back to `ctx.options?.weapons ?? []`.
 */
export type ContentFormCtx = {
  campaignId?: string
  entityId?: string
  /**
   * Parent reset/discard generation for master-detail panel Show/Hide. Omitted when
   * no reset boundary exists (stories, nested resource tabs).
   */
  masterDetailVisibilityResetEpoch?: number
  mode?: 'create' | 'edit'
  /**
   * Ownership of the entity being authored: `'homebrew'` on create, the saved
   * entity's `source` on edit. Lets embedded master-detail editors derive
   * per-row delete-locking (system rows are protected) without a per-row
   * `source` field on the embedded element.
   */
  entityCatalogLayer?: CatalogLayer
  /** Immutable catalog slug on edit — omitted from RHF because slug is envelope-only. */
  entitySlug?: string
  /** Campaign catalog ruleset from the campaign record (authoring catalogs, equipment scope, monster provider). */
  rulesetId?: SystemRulesetId
  /** Entity ruleset on edit — artwork and entity-facing identity; does not override campaign catalog ruleset. */
  entityRulesetId?: SystemRulesetId
  /** Resolved campaign rule overrides (defaults when absent). */
  campaignRules?: ResolvedCampaignRules
  /** Resolved spellcasting progression records (seed + campaign patch). */
  spellcastingProgression?: ResolvedSpellcastingProgressionConfig
  /** Campaign-resolved creature type labels and active ids. */
  creatureTypeVocabulary?: CreatureTypeVocabulary
  creatureFamilyVocabulary?: CreatureFamilyVocabulary
  classCatalogStatus?: 'pending' | 'ready' | 'error'
  /** Campaign-resolved damage type labels and active ids (elemental + planar). */
  damageTypeVocabulary?: DamageTypeVocabulary
  /** Campaign-resolved sense labels and active ids. */
  senseVocabulary?: SenseVocabulary
  /** Campaign-resolved language labels and active ids. */
  languageVocabulary?: LanguageVocabulary
  /** Campaign-resolved spell school labels, descriptions, and active ids. */
  spellSchoolVocabulary?: SpellSchoolVocabulary
  /** Campaign-resolved creature size labels and active ids. */
  sizeVocabulary?: SizeVocabulary
  /** Campaign-resolved effect condition labels and active ids. */
  conditionVocabulary?: ConditionVocabulary
  /** Campaign-resolved weapon property labels and active ids. */
  weaponPropertyVocabulary?: WeaponPropertyVocabulary
  options?: Partial<ContentFormOptionSets>
  /**
   * Equipment keyed by canonical `equipment.id` from the campaign list query.
   * Authoritative for reference **resolution** — includes drafts not shown in `forReference()` pickers.
   */
  equipmentCatalogById?: ReadonlyMap<string, Equipment>
  /** Effective skill proficiencies keyed by slug for monster catalog rules. */
  skillCatalogBySlug?: ReadonlyMap<string, SkillProficiency>
  /** `ready` once `equipmentCatalogById` is the campaign's effective catalog. */
  equipmentCatalogStatus?: 'pending' | 'ready' | 'error'
  /** `ready` once `skillCatalogBySlug` is the campaign's effective catalog. */
  skillCatalogStatus?: 'pending' | 'ready' | 'error'
  /**
   * Spells keyed by canonical `spell.id` from the campaign list query (system + homebrew).
   * Authoritative for reference **resolution** — includes drafts not shown in `forReference()` pickers.
   * See `packages/contracts/docs/spell-reference-resolution.md`.
   */
  spellCatalogById?: ReadonlyMap<string, Spell>
  /**
   * Spells query lifecycle. Maps to `SpellCatalogLoadState` via `mapAuthoringSpellCatalogLoadState`.
   * Do not report `unknown-spell` while `pending` or `error`.
   */
  spellCatalogStatus?: 'pending' | 'ready' | 'error'
  /** Campaign armor-class scale captured for this authoring session. */
  armorClassRules?: ArmorClassRules
  /** Selected member class affinity ids for orphan chip union on edit load. */
  organizationMemberClassAffinitySeedIds?: readonly string[]
  /** Selected member species affinity ids for orphan chip union on edit load. */
  organizationMemberSpeciesAffinitySeedIds?: readonly string[]
  /** Persisted parent location id for orphan union on location edit load. */
  locationParentLocationIdSeed?: string
  /** Saved creature sizes so an inactive vocabulary size stays visible on edit. */
  creatureSizesSeedIds?: readonly string[]
  /** Live practice recommendations from preset bridge — authoring guidance only. */
  organizationPracticeRecommendationIds?: readonly OrganizationPractice[]
  /** Standalone vs quick-create organization field visibility (`full` default). */
  organizationFormPresentation?: 'full' | 'quick'
  /**
   * Parent content validation intent — `draft` when parent is unpublished/draft,
   * `publish` when editing published content. Drives read-only vs mutable table kind UI.
   */
  validationIntent?: ContentValidationIntent
  /** Authoritative equipment kind on family create/edit routes (from route or entity). */
  equipmentKind?: EquipmentKind
  /** Equipment family URL segment for breadcrumbs and back links. */
  equipmentFamily?: string
  /**
   * Row ids on the latest saved entity, keyed by field path. Membership means
   * the row has been persisted. It does not mean the row originated as system
   * content.
   */
  persistedIdentityRowIdsByPath?: Readonly<Record<string, readonly string[]>>
  /**
   * Row ids present when a system entity was first loaded in this editor
   * session. Membership is the only system-provenance signal. Later saves must
   * not add ids to this set.
   */
  embeddedSystemOriginRowIds?: Readonly<Record<string, readonly string[]>>
}

/** Optional context for `toInput` — present on edit, omitted on create. */
export type ContentFormInputCtx<TEntity> = {
  entity?: TEntity
  weaponCategoryBySlug?: Readonly<Partial<Record<string, WeaponCategory>>>
  campaignRules?: ResolvedCampaignRules
  /** Injected on family routes when the Kind field is omitted from the form. */
  equipmentKind?: EquipmentKind
  /** Same snapshot as {@link ContentFormCtx.armorClassRules} for offset conversion. */
  armorClassRules?: ArmorClassRules
}

/**
 * Each content type owns a form definition that describes how to:
 * - Render fields (`buildFields`)
 * - Seed the edit form from a stored entity (`toFormValues`)
 * - Map validated form values to the create API input (`toInput`)
 *
 * `toFormValues` and `toInput` are **pure functions** (no side effects, no
 * rendering) so the drift test suite can exercise them without mounting anything.
 */
export interface ContentFormDef<
  TEntity extends { id: string; name: string },
  TFormValues extends FieldValues,
  TCreateInput,
  TPreviewResources = unknown,
> {
  /** Kebab-case route key used in URLs and API paths (e.g. `'species'`). */
  routeKey: ContentTypeKey
  /** When true, {@link serializeContentFormInput} may attach validated form `media`. */
  supportsManagedMedia?: boolean
  /** Content media policy domain; set when `supportsManagedMedia` is true. */
  mediaDomain?: ContentMediaDomain
  /** Zod schema validated on submit. Must match `TFormValues`. */
  schema: ZodType<TFormValues>
  /** Relaxed schema for draft saves — falls back to `schema` when omitted. */
  draftSchema?: ZodType<FieldValues>
  /** Campaign-aware schema when the default `schema` is not sufficient. */
  resolveSchema?: (
    ctx: ContentFormCtx,
    validationIntent?: ContentValidationIntent,
  ) => ZodType<FieldValues>
  /** Returns the ordered `FormItem[]` for this type. */
  buildFields: (ctx: ContentFormCtx) => FormItem[]
  /**
   * Optional value sync rules executed by the form shell when driver fields change.
   */
  valueSyncs?: FormValueSync[] | ((ctx: ContentFormCtx) => FormValueSync[])
  /** Name field hoisted above tabs / the rest of the form in create/edit shells. */
  nameField: (ctx: ContentFormCtx) => FormItem
  /**
   * When set, create/edit shells render a `<TabbedForm>` instead of `<Form>`.
   * Tab field lists are the source of truth; `buildFields` should delegate to
   * `contentFormFields(this, ctx)` for drift tests.
   */
  buildTabs?: (ctx: ContentFormCtx) => TabbedFormTab[]
  /**
   * Maps a stored entity to form defaults for the edit shell.
   * Partial so optional fields don't need explicit `undefined`.
   */
  toFormValues: (entity: TEntity, ctx?: ContentFormValuesCtx) => Partial<TFormValues>
  /**
   * Initial values for the create shell. Merged over synthesized field defaults
   * from `buildFields` (e.g. nested `movement` rows need `{ movement: [{ mode, feet }] }`).
   */
  createDefaultValues?: Partial<TFormValues>
  /** Fresh create defaults per form instance (e.g. new opaque ids). Overrides `createDefaultValues` when set. */
  resolveCreateDefaultValues?: () => Partial<TFormValues>
  /**
   * Maps validated form values to the API input shape.
   * Pass `{ entity }` on edit so slug and nested ids stay locked after create.
   * The type-level drift test asserts this matches the contract DTO.
   */
  toInput: (
    formValues: TFormValues,
    ctx?: ContentFormInputCtx<TEntity>,
    validationIntent?: ContentValidationIntent,
  ) => TCreateInput
  /**
   * Normalized overlay body for baseline/draft diffs on system updates. Must match
   * the tree used after load `reset`, without intent-schema defaults.
   */
  normalizeOverlayBody?: (
    formValues: TFormValues,
    ctx: ContentFormInputCtx<TEntity> | undefined,
    validationIntent: ContentValidationIntent,
  ) => Record<string, unknown>
  /** Required when `normalizeOverlayBody` is set — must match API `overlayParticipantId`. */
  overlayParticipantId?: SystemOverlayParticipantId
  /** Optional campaign-changes drawer section ownership and value presenters. */
  customization?: ContentFormCustomizationConfig
  /** List query hook; the edit shell uses it to seed the form from cache. */
  useListQuery: (campaignId: string | undefined) => ContentListQueryResult<TEntity>
  /** Full list payload including `overlayFailures` for edit gating. */
  useListQueryResult: (campaignId: string | undefined) => ContentListFullQueryResult<TEntity>
  /** Query key factory; used to invalidate the list after a successful mutation. */
  queryKey: (campaignId: string) => readonly unknown[]
  /**
   * Additional query keys to invalidate after a successful create/update (e.g.
   * classes also refresh skill proficiencies when class names change).
   */
  invalidateQueryKeys?: (campaignId: string) => readonly (readonly unknown[])[]
  /** Augments edit layout context after list options resolve (e.g. orphan chip seeds). */
  enrichEditLayoutCtx?: (ctx: ContentFormCtx, entity: TEntity) => ContentFormCtx
  /**
   * Coverage mode for the drift test suite:
   * - `'roundtrip-only'` (default): verifies `toFormValues` → `toInput` →
   *   `schema.parse` round-trips against `@rpg/catalog` fixtures.
   * - `'structural'`: additionally compares Zod shape paths to
   *   `flattenFields(buildFields({}))` paths for flat types.
   */
  coverage?: 'structural' | 'roundtrip-only'
  /**
   * When set, create/edit shells use PageShell width="wide" and reserve the preview rail slot.
   * Projection builders are required when `preview` is present.
   */
  preview?: ContentFormPreviewConfig<TFormValues, TPreviewResources>
  /** Displayed AC fields depend on the campaign ruleset and must snapshot it. */
  armorClassRulesSensitive?: boolean
  /**
   * When set, prepare write uses this transform for `{ payload, provenance }` instead of
   * identity provenance on `serializeContentFormInput` alone.
   */
  serializePreparedWrite?: (
    input: PrepareSerializedContentFormWriteInput<TFormValues>,
  ) => ContentPreparedWrite<Record<string, unknown>>
}

export type ContentFormValuesCtx = {
  armorClassRules?: ArmorClassRules
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- all params are erased at the shared form boundary; each def is strongly typed internally
export type AnyContentFormDef = ContentFormDef<any, any, any, any>

/** Create-shell default values — prefers `resolveCreateDefaultValues` when the def provides it. */
export function resolveContentFormCreateDefaultValues(
  def: Pick<AnyContentFormDef, 'createDefaultValues' | 'resolveCreateDefaultValues'>,
): Partial<FieldValues> | undefined {
  if (def.resolveCreateDefaultValues) {
    return def.resolveCreateDefaultValues()
  }
  return def.createDefaultValues
}

/** Flat field list for drift tests — name field, then tabs or `buildFields`. */
export function contentFormAllFields(
  def: Pick<AnyContentFormDef, 'buildFields' | 'buildTabs' | 'nameField'>,
  ctx: ContentFormCtx,
): FormItem[] {
  return [def.nameField(ctx), ...contentFormFields(def, ctx)]
}

/** Body field list — tabs when present, else `buildFields` (excludes hoisted name). */
export function contentFormFields(
  def: Pick<AnyContentFormDef, 'buildFields' | 'buildTabs'>,
  ctx: ContentFormCtx,
): FormItem[] {
  if (def.buildTabs) {
    return def.buildTabs(ctx).flatMap((tab) => [...tab.fields, ...(tab.resolverFields ?? [])])
  }
  return def.buildFields(ctx)
}
