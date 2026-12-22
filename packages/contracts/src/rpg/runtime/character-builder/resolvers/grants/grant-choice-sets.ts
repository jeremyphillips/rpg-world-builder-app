import type { ContentGrant } from '../../../../content/lib/grants'
import { getFeatCategoryLabel } from '../../../../vocab/feat'
import { getLanguageLabel } from '../../../../vocab/language'
import { formatEquipmentPoolLabel } from '../../../../content/lib/grants/equipment-grant'
import type { EquipmentGrant } from '../../../../content/lib/grants/equipment-grant'
import { resolveLanguagesFromChoiceSource } from '../../../creature/grants/languages'
import {
  armorPoolChoiceOptions,
  listArmorMatchingPool,
  listSkillsMatchingPool,
  listWeaponsMatchingPool,
  skillPoolChoiceOptions,
  weaponPoolChoiceOptions,
} from '../../../creature/proficiency/proficiencies'
import { resolveToolPoolChoiceOptions } from '../proficiency/resolve-tool-pool-choice-options'
import { resolveProficiencyChoicePresentation } from '../proficiency/resolve-proficiency-choice-presentation'
import type {
  ChoiceSet,
  ChoiceSetPoolSource,
  ChoiceSetProvenance,
  ChoiceSourceType,
  ChoiceType,
} from '../../choice-set'
import { buildChoiceSetId } from '../../choice-set'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../../context'
import type { CharacterBuilderDraft } from '../../draft/draft'
import type { CharacterClass } from '../../../../content/classes/class'
import {
  buildEligibleFeatChoiceOptions,
  resolveFeatContentId,
  type FeatChoiceEligibilityInput,
} from '../feats/feat-grant-eligibility'
import type { ActiveGrantOccurrence } from './collect-active-character-grants'

export type GrantChoiceSetContext = {
  sourceType: ChoiceSourceType
  sourceId: string
  slot: string
  label?: string
  provenance?: ChoiceSetProvenance
}

const PROFICIENCY_CHOICE_TYPES = new Set<ChoiceType>([
  'skillProficiency',
  'weaponProficiency',
  'toolProficiency',
  'armorTraining',
  'language',
])

function rulesetIdFromContentId(contentId: string): string {
  const colonIndex = contentId.indexOf(':')
  return colonIndex >= 0 ? contentId.slice(0, colonIndex) : contentId
}

function resolveEquipmentOptionLabel(
  equipmentId: string,
  catalogIndex: CharacterBuildCatalogIndex,
): string {
  return catalogIndex.equipment.get(equipmentId)?.name ?? equipmentId
}

function buildGrantChoiceSet(
  ctx: GrantChoiceSetContext,
  choiceType: ChoiceType,
  min: number,
  max: number,
  options: ChoiceSet['options'],
  required: boolean,
  label?: string,
  poolSource?: ChoiceSetPoolSource,
): ChoiceSet {
  const provenance = ctx.provenance
  const base: ChoiceSet = {
    id: buildChoiceSetId(ctx.sourceType, ctx.sourceId, ctx.slot),
    sourceType: ctx.sourceType,
    sourceId: ctx.sourceId,
    choiceType,
    min,
    max,
    options,
    required,
    provenance,
    ...(poolSource ? { poolSource } : {}),
    label: label ?? ctx.label ?? 'Choose',
  }

  if (PROFICIENCY_CHOICE_TYPES.has(choiceType)) {
    return {
      ...base,
      label: resolveProficiencyChoicePresentation(base).heading,
    }
  }

  return base
}

function equipmentPoolOptions(
  pool: Extract<EquipmentGrant, { kind: 'choice' }>['pool'],
  catalogIndex: CharacterBuildCatalogIndex,
): ChoiceSet['options'] {
  if (pool.source === 'explicit') {
    return pool.equipmentSlugs.map((id) => ({
      id,
      label: resolveEquipmentOptionLabel(id, catalogIndex),
    }))
  }
  return [{ id: pool.source, label: formatEquipmentPoolLabel(pool) }]
}

export type GrantChoiceSetBuildContext = {
  draft: CharacterBuilderDraft
  occurrence: ActiveGrantOccurrence
  orderedFeatOccurrences: readonly ActiveGrantOccurrence[]
  characterClass?: CharacterClass
  buildContext?: CharacterBuildContext
}

function featChoiceSet(
  grant: Extract<ContentGrant, { kind: 'featChoice' }>,
  ctx: GrantChoiceSetContext,
  catalogIndex: CharacterBuildCatalogIndex,
  build?: GrantChoiceSetBuildContext,
): ChoiceSet {
  const options = build
    ? buildEligibleFeatChoiceOptions({
        draft: build.draft,
        catalogIndex,
        occurrence: build.occurrence,
        grant,
        characterClass: build.characterClass,
        buildContext: build.buildContext,
        orderedFeatOccurrences: build.orderedFeatOccurrences,
      } satisfies FeatChoiceEligibilityInput)
    : (grant.recommendedFeatIds ?? []).flatMap((slug) => {
        const id = resolveFeatContentId(slug, catalogIndex)
        if (!id) return []
        const feat = catalogIndex.featsById.get(id)
        if (!feat?.name) return []
        return [{ id, label: feat.name }]
      })
  const categoryLabel = getFeatCategoryLabel(grant.category)

  return buildGrantChoiceSet(
    ctx,
    'feat',
    grant.choose,
    grant.choose,
    options,
    false,
    `Choose ${categoryLabel} Feat`,
  )
}

function languageChoiceSet(
  grant: Extract<ContentGrant, { kind: 'languageChoice' }>,
  ctx: GrantChoiceSetContext,
  catalogIndex: CharacterBuildCatalogIndex,
): ChoiceSet {
  const from = grant.from ?? []
  const categories = grant.categories ?? []
  const resolved = resolveLanguagesFromChoiceSource({
    languages: catalogIndex.languages,
    from,
    categories,
  })

  const options =
    from.length > 0
      ? from.map((id) => {
          const language = resolved.find((row) => row.id === id)
          return {
            id,
            label: language?.label ?? getLanguageLabel(id),
          }
        })
      : resolved.map((language) => ({ id: language.id, label: language.label }))

  return buildGrantChoiceSet(
    ctx,
    'language',
    grant.choose,
    grant.choose,
    options,
    options.length > 0,
  )
}

function skillProficiencyChoiceSet(
  grant: Extract<ContentGrant, { kind: 'skillProficiency' }>,
  ctx: GrantChoiceSetContext,
  catalogIndex: CharacterBuildCatalogIndex,
): ChoiceSet | undefined {
  if (grant.grant.kind !== 'choice') return undefined

  const pool = grant.grant.pool
  const options = skillPoolChoiceOptions(
    listSkillsMatchingPool({ pool, skills: catalogIndex.skillProficiencies }),
  )

  return buildGrantChoiceSet(
    ctx,
    'skillProficiency',
    grant.grant.choose,
    grant.grant.choose,
    options,
    true,
    undefined,
    pool.source === 'any' ? 'any' : undefined,
  )
}

function weaponProficiencyChoiceSet(
  grant: Extract<ContentGrant, { kind: 'weaponProficiency' }>,
  ctx: GrantChoiceSetContext,
  catalogIndex: CharacterBuildCatalogIndex,
): ChoiceSet | undefined {
  if (grant.grant.kind !== 'choice') return undefined

  const pool = grant.grant.pool
  const rulesetId = rulesetIdFromContentId(ctx.sourceId)
  const options =
    pool.source === 'explicit'
      ? pool.weaponSlugs.map((id) => ({ id, label: id }))
      : weaponPoolChoiceOptions(
          listWeaponsMatchingPool({
            pool,
            equipment: catalogIndex.equipment,
            rulesetId,
          }),
        )

  return buildGrantChoiceSet(
    ctx,
    'weaponProficiency',
    grant.grant.choose,
    grant.grant.choose,
    options,
    true,
  )
}

function toolProficiencyChoiceSet(
  grant: Extract<ContentGrant, { kind: 'toolProficiency' }>,
  ctx: GrantChoiceSetContext,
  catalogIndex: CharacterBuildCatalogIndex,
): ChoiceSet | undefined {
  if (grant.grant.kind !== 'choice') return undefined

  const pool = grant.grant.pool
  const rulesetId = rulesetIdFromContentId(ctx.sourceId)
  const options = resolveToolPoolChoiceOptions(pool, catalogIndex.equipment, rulesetId)

  return buildGrantChoiceSet(
    ctx,
    'toolProficiency',
    grant.grant.choose,
    grant.grant.choose,
    options,
    options.length > 0,
    undefined,
    pool.source === 'any' ? 'any' : undefined,
  )
}

function armorTrainingChoiceSet(
  grant: Extract<ContentGrant, { kind: 'armorTraining' }>,
  ctx: GrantChoiceSetContext,
  catalogIndex: CharacterBuildCatalogIndex,
): ChoiceSet | undefined {
  if (grant.grant.kind !== 'choice') return undefined

  const pool = grant.grant.pool
  const rulesetId = rulesetIdFromContentId(ctx.sourceId)
  const options =
    pool.source === 'explicit'
      ? pool.armorSlugs.map((id) => ({ id, label: id }))
      : armorPoolChoiceOptions(
          listArmorMatchingPool({
            pool,
            equipment: catalogIndex.equipment,
            rulesetId,
          }),
        )

  return buildGrantChoiceSet(
    ctx,
    'armorTraining',
    grant.grant.choose,
    grant.grant.choose,
    options,
    true,
  )
}

function equipmentGrantChoiceSet(
  grant: Extract<ContentGrant, { kind: 'equipment' }>,
  ctx: GrantChoiceSetContext,
  catalogIndex: CharacterBuildCatalogIndex,
): ChoiceSet | undefined {
  if (grant.grant.kind !== 'choice') return undefined

  return buildGrantChoiceSet(
    ctx,
    'equipment',
    grant.grant.choose,
    grant.grant.choose,
    equipmentPoolOptions(grant.grant.pool, catalogIndex),
    true,
    'Choose Equipment',
  )
}

function toChoiceSets(choiceSet: ChoiceSet | undefined): ChoiceSet[] {
  return choiceSet ? [choiceSet] : []
}

type GrantChoiceSetConverter<K extends ContentGrant['kind']> = (
  grant: Extract<ContentGrant, { kind: K }>,
  ctx: GrantChoiceSetContext,
  catalogIndex: CharacterBuildCatalogIndex,
  build?: GrantChoiceSetBuildContext,
) => ChoiceSet[]

/** Every persisted grant kind declares how it participates in builder choices. */
export type GrantChoiceSetConverters = {
  [K in ContentGrant['kind']]: GrantChoiceSetConverter<K> | null
}

// Null entries do not create a character builder choice set.
const GRANT_CHOICE_SET_CONVERTERS: GrantChoiceSetConverters = {
  sense: null,
  resistances: null,
  damageType: null,
  movement: null,
  languages: null,
  spells: null,
  rollAdjustment: null,
  saveOutcomeOverride: null,
  exclusiveGrantChoice: null,
  featChoice: (grant, ctx, catalogIndex, build) => [featChoiceSet(grant, ctx, catalogIndex, build)],
  languageChoice: (grant, ctx, catalogIndex) => [languageChoiceSet(grant, ctx, catalogIndex)],
  skillProficiency: (grant, ctx, catalogIndex) =>
    toChoiceSets(skillProficiencyChoiceSet(grant, ctx, catalogIndex)),
  weaponProficiency: (grant, ctx, catalogIndex) =>
    toChoiceSets(weaponProficiencyChoiceSet(grant, ctx, catalogIndex)),
  toolProficiency: (grant, ctx, catalogIndex) =>
    toChoiceSets(toolProficiencyChoiceSet(grant, ctx, catalogIndex)),
  armorTraining: (grant, ctx, catalogIndex) =>
    toChoiceSets(armorTrainingChoiceSet(grant, ctx, catalogIndex)),
  equipment: (grant, ctx, catalogIndex) =>
    toChoiceSets(equipmentGrantChoiceSet(grant, ctx, catalogIndex)),
}

/** Maps a single atomic grant to zero or more ChoiceSets when the grant is player-selected. */
export function contentGrantToChoiceSets(
  grant: ContentGrant,
  ctx: GrantChoiceSetContext,
  catalogIndex: CharacterBuildCatalogIndex,
  build?: GrantChoiceSetBuildContext,
): ChoiceSet[] {
  const converter = GRANT_CHOICE_SET_CONVERTERS[grant.kind] as GrantChoiceSetConverter<
    typeof grant.kind
  > | null
  return converter ? converter(grant, ctx, catalogIndex, build) : []
}
