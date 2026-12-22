import {
  classFeatureSchema,
  createClassDraftInputSchema,
  createClassInputSchema,
  resolveClassAbilityScoreOrder,
  type CharacterClass,
  type ClassFeature,
  type ClassGainProgression,
  type ClassProficiencies,
  type ContentValidationIntent,
  type CreateClassInput,
  type Spellcasting,
  hitDieSchema,
} from '@rpg/contracts'

import {
  finalizeContentInput,
  slugForInputParse,
} from '../../lib/forms/registry/content-form-key-helpers'
import type { ContentFormInputCtx } from '../../lib/forms/registry/content-form-registry'
import type {
  ClassFormParsedValues,
  ClassFormRawValues,
  ClassFormValues,
} from './class-form-fields'
import {
  alignProgressionToModel,
  detectRegularGain,
  materializeRegularGain,
  spellChangePackageFromPolicy,
  spellChangePolicyFromPackage,
  spellSelectionChangePackageFromPolicy,
  spellSelectionFromForm,
  type SpellChangePackage,
} from './class-spell-selection-form.lib'
import { createAsiFeature } from './class-asi-features'
import { createSubclassChoiceFeature } from './class-subclass-choice-features'
import { featuresFromFormValues, featureToFormRow } from './class-feature-form-fields'
import { normalizeArmorProficiencyGrantSet } from './class-armor-proficiency-helpers'
import { normalizeWeaponProficiencyGrantSet } from './class-weapon-proficiency-helpers'
import {
  startingEquipmentEmptyFormValues,
  startingEquipmentFromFormValues,
} from './character-creation/class-starting-equipment-form-values'
import { characterCreationProficienciesFromFormValues } from './character-creation/class-character-creation-proficiencies-form-values'

export function proficienciesToFormValues(proficiencies: ClassProficiencies) {
  return {
    savingThrows: proficiencies.savingThrows,
    armor: {
      categories: proficiencies.armor.categories,
      items: proficiencies.armor.items ?? [],
    },
    weapons: {
      categories: proficiencies.weapons.categories,
      items: proficiencies.weapons.items ?? [],
    },
    tools: {
      categories: proficiencies.tools?.categories ?? [],
      items: proficiencies.tools?.items ?? [],
    },
    skills: {
      items: proficiencies.skills.items ?? [],
    },
  }
}

function normalizeClassToolProficiencies(
  tools: ClassFormValues['proficiencies']['tools'],
): ClassProficiencies['tools'] {
  const categories = [...tools.categories]
  const items = tools.items ?? []
  if (categories.length === 0 && items.length === 0) return undefined
  return {
    categories,
    items: [...items],
  }
}

export function proficienciesFromFormValues(
  proficiencies: ClassFormValues['proficiencies'],
  weaponProficiencyMode: ClassFormValues['weaponProficiencyMode'],
  hasSpecificArmor: boolean,
): ClassProficiencies {
  const tools = normalizeClassToolProficiencies(proficiencies.tools)
  const weapons = normalizeWeaponProficiencyGrantSet({
    categories: proficiencies.weapons.categories,
    items: proficiencies.weapons.items,
    mode: weaponProficiencyMode,
  })
  const armor = normalizeArmorProficiencyGrantSet({
    categories: proficiencies.armor.categories,
    items: proficiencies.armor.items,
    hasSpecificArmor,
  })

  return {
    savingThrows: proficiencies.savingThrows,
    armor,
    weapons,
    ...(tools ? { tools } : {}),
    skills: { categories: [], items: proficiencies.skills.items ?? [] },
  }
}

function proficienciesForInput(
  proficiencies: ClassFormValues['proficiencies'],
  weaponProficiencyMode: ClassFormValues['weaponProficiencyMode'],
  hasSpecificArmor: boolean,
  validationIntent: ContentValidationIntent,
): ClassProficiencies | undefined {
  const parsed = proficienciesFromFormValues(proficiencies, weaponProficiencyMode, hasSpecificArmor)
  if (validationIntent === 'draft' && parsed.savingThrows.length === 0) {
    return undefined
  }
  return parsed
}

function classCharacterCreationInputFromForm(
  values: ClassFormParsedValues,
  entity?: CharacterClass,
): CreateClassInput['characterCreation'] | undefined {
  const startingEquipment = startingEquipmentFromFormValues(
    values.characterCreation?.startingEquipment,
    entity?.characterCreation?.startingEquipment,
  )
  const proficiencies = characterCreationProficienciesFromFormValues(
    values.characterCreation?.proficiencies,
    entity,
  )
  if (!startingEquipment && !proficiencies) return undefined

  const abilityScoreOrder = resolveClassAbilityScoreOrder({
    abilityScoreOrder: values.characterCreation?.abilityScoreOrder,
    primaryAbilities: values.primaryAbilities,
  })

  return {
    ...(startingEquipment ? { startingEquipment } : {}),
    ...(proficiencies ? { proficiencies } : {}),
    abilityScoreOrder: [...abilityScoreOrder],
  }
}

function featuresForInput(
  rows: ClassFormValues['features'],
  existing: readonly ClassFeature[] | undefined,
  validationIntent: ContentValidationIntent,
  className: string,
): ClassFeature[] {
  const features = featuresFromFormValues(rows, existing, { className })
  if (validationIntent === 'publish') return features
  return features.filter((feature) => classFeatureSchema.safeParse(feature).success)
}

type ClassWirePayloadParts = {
  characterCreation: ReturnType<typeof classCharacterCreationInputFromForm>
  proficiencies: ClassProficiencies | undefined
  features: ClassFeature[]
}

function resolvedHitDieForWire(
  hitDie: ClassFormValues['hitDie'],
): ClassFormParsedValues['hitDie'] | undefined {
  if (hitDie === '' || hitDie === undefined) return undefined
  const parsed = hitDieSchema.safeParse(typeof hitDie === 'string' ? Number(hitDie) : hitDie)
  return parsed.success ? parsed.data : undefined
}

function classWirePayloadBase(
  values: ClassFormValues,
  ctx: ContentFormInputCtx<CharacterClass> | undefined,
  parts: ClassWirePayloadParts,
) {
  return {
    slug: slugForInputParse(values.name, ctx),
    name: values.name,
    description: values.description || undefined,
    spellcasting: spellcastingFromFormValues(values),
    features: parts.features,
    ...(parts.characterCreation ? { characterCreation: parts.characterCreation } : {}),
  }
}

function classDraftWirePayload(
  values: ClassFormValues,
  ctx: ContentFormInputCtx<CharacterClass> | undefined,
  parts: ClassWirePayloadParts,
) {
  return {
    ...classWirePayloadBase(values, ctx, parts),
    ...(values.primaryAbilities?.length ? { primaryAbilities: values.primaryAbilities } : {}),
    ...(resolvedHitDieForWire(values.hitDie) !== undefined
      ? { hitDie: resolvedHitDieForWire(values.hitDie) }
      : {}),
    ...(parts.proficiencies ? { proficiencies: parts.proficiencies } : {}),
  }
}

function classPublishWirePayload(
  values: ClassFormValues,
  ctx: ContentFormInputCtx<CharacterClass> | undefined,
  parts: ClassWirePayloadParts,
) {
  return {
    ...classWirePayloadBase(values, ctx, parts),
    primaryAbilities: values.primaryAbilities,
    hitDie: resolvedHitDieForWire(values.hitDie)!,
    proficiencies: parts.proficiencies!,
  }
}

function classWirePayloadParts(
  values: ClassFormValues,
  ctx: ContentFormInputCtx<CharacterClass> | undefined,
  validationIntent: ContentValidationIntent,
): ClassWirePayloadParts {
  return {
    characterCreation: classCharacterCreationInputFromForm(
      values as ClassFormParsedValues,
      ctx?.entity,
    ),
    proficiencies: proficienciesForInput(
      values.proficiencies,
      values.weaponProficiencyMode,
      values.armorProficiencyMode === 'specific',
      validationIntent,
    ),
    features: featuresForInput(
      values.features,
      ctx?.entity?.features,
      validationIntent,
      values.name,
    ),
  }
}

function classWirePayload(
  values: ClassFormValues,
  ctx: ContentFormInputCtx<CharacterClass> | undefined,
  validationIntent: ContentValidationIntent,
) {
  const parts = classWirePayloadParts(values, ctx, validationIntent)
  return validationIntent === 'draft'
    ? classDraftWirePayload(values, ctx, parts)
    : classPublishWirePayload(values, ctx, parts)
}

export function buildClassCreateInput(
  values: ClassFormValues,
  ctx: ContentFormInputCtx<CharacterClass> | undefined,
  validationIntent: ContentValidationIntent = 'publish',
) {
  const schema = validationIntent === 'draft' ? createClassDraftInputSchema : createClassInputSchema
  const input = schema.parse(classWirePayload(values, ctx, validationIntent))
  return finalizeContentInput(input, ctx) as CreateClassInput
}

export function spellcastingToFormValues(
  spellcasting: Spellcasting | undefined,
): ClassFormValues['spellcasting'] {
  if (!spellcasting) {
    return undefined
  }

  return {
    slotProgressionId: spellcasting.slotProgressionId,
    progression: spellcasting.progression,
    ability: spellcasting.ability,
    requiredGear: spellcasting.requiredGear,
    focusKinds: spellcasting.focusKinds,
    recommendedGear: spellcasting.recommendedGear,
    recommendations: spellcasting.recommendations,
  }
}

export function spellSelectionModelToFormValues(
  spellcasting: Spellcasting | undefined,
): ClassFormValues['spellSelectionModel'] {
  return spellcasting?.spellSelection?.model
}

export function spellSelectionChangePackageToFormValues(
  spellcasting: Spellcasting | undefined,
): SpellChangePackage | undefined {
  if (!spellcasting?.spellSelection) return undefined
  return spellSelectionChangePackageFromPolicy(spellcasting.spellSelection.change)
}

export function cantripChangePackageToFormValues(
  spellcasting: Spellcasting | undefined,
): SpellChangePackage | undefined {
  if (!spellcasting?.cantripSelection) return undefined
  return spellChangePackageFromPolicy(spellcasting.cantripSelection.change)
}

export function spellbookAcquisitionToFormValues(spellcasting: Spellcasting | undefined): {
  irregular: boolean
  starting?: number
  perLevel?: number
  throughLevel?: number
  curve?: ClassGainProgression
} {
  if (spellcasting?.spellSelection?.model !== 'prepareFromLearnedCollection') {
    return { irregular: false }
  }

  const acquisition = spellcasting.spellSelection.acquisition
  const regular = detectRegularGain(acquisition)
  if (regular) {
    return {
      irregular: false,
      starting: regular.starting,
      perLevel: regular.perLevel,
      throughLevel: regular.throughLevel,
    }
  }

  return {
    irregular: true,
    curve: acquisition,
  }
}

function resolveSpellbookAcquisitionFromFormValues(
  values: ClassFormValues,
): ClassGainProgression | undefined {
  if (values.spellSelectionModel !== 'prepareFromLearnedCollection') return undefined

  if (values.spellbookAcquisitionIrregular) {
    return values.spellbookAcquisitionCurve ?? { curve: { rows: [] }, extension: 'zero' }
  }

  const {
    spellbookAcquisitionStarting,
    spellbookAcquisitionPerLevel,
    spellbookAcquisitionThroughLevel,
  } = values
  if (
    spellbookAcquisitionStarting === undefined ||
    spellbookAcquisitionPerLevel === undefined ||
    spellbookAcquisitionThroughLevel === undefined
  ) {
    return { curve: { rows: [] }, extension: 'zero' }
  }

  return materializeRegularGain({
    starting: spellbookAcquisitionStarting,
    perLevel: spellbookAcquisitionPerLevel,
    throughLevel: spellbookAcquisitionThroughLevel,
  })
}

function hasCompleteSpellcastingCore(values: ClassFormValues): boolean {
  return Boolean(
    values.hasSpellcasting &&
    values.spellcasting?.slotProgressionId &&
    values.spellcasting?.ability &&
    values.spellSelectionModel,
  )
}

// fallow-ignore-next-line complexity
function applyOptionalSpellcastingFields(
  result: Spellcasting,
  spellcasting: NonNullable<ClassFormValues['spellcasting']>,
  grantsCantrips: boolean,
): void {
  const alignedProgression = alignProgressionToModel(
    result.spellSelection?.model,
    spellcasting.progression,
  )
  const progression = { ...(alignedProgression ?? {}) }
  if (!grantsCantrips) {
    delete progression.cantrips
  }
  if (Object.keys(progression).length > 0) {
    result.progression = progression
  }
  if (spellcasting.recommendations?.length) {
    result.recommendations = spellcasting.recommendations
  }
  if (spellcasting.requiredGear?.length) {
    result.requiredGear = spellcasting.requiredGear
  }
  if (spellcasting.focusKinds?.length) {
    result.focusKinds = spellcasting.focusKinds
  }
  if (spellcasting.recommendedGear?.length) {
    result.recommendedGear = spellcasting.recommendedGear
  }
}

export {
  CLASS_SPELLCASTING_PREVIEW_PARENT_FIELD_KEYS,
  type ClassSpellcastingPreviewParentFieldKey,
} from './class-spellcasting-preview-parent-field-keys'
import {
  CLASS_SPELLCASTING_PREVIEW_PARENT_FIELD_KEYS,
  type ClassSpellcastingPreviewParentFieldKey,
} from './class-spellcasting-preview-parent-field-keys'

const CLASS_SPELLCASTING_FEATURE_ROW_PARENT_PREFIX = '../../' as const

function readSpellcastingParentWatchValue(
  values: Record<string, unknown>,
  field: ClassSpellcastingPreviewParentFieldKey,
  parentPrefix: string,
): unknown {
  return values[`${parentPrefix}${field}`]
}

/** Merge parent-level class form watch values and run the canonical spellcasting adapter. */
export function spellcastingFromClassFormWatch(
  values: Record<string, unknown>,
  parentPrefix = CLASS_SPELLCASTING_FEATURE_ROW_PARENT_PREFIX,
): Spellcasting | undefined {
  const formSlice = {
    hasSpellcasting: readSpellcastingParentWatchValue(values, 'hasSpellcasting', parentPrefix),
    grantsCantrips: readSpellcastingParentWatchValue(values, 'grantsCantrips', parentPrefix),
    spellcasting: readSpellcastingParentWatchValue(values, 'spellcasting', parentPrefix),
    spellSelectionModel: readSpellcastingParentWatchValue(
      values,
      'spellSelectionModel',
      parentPrefix,
    ),
    spellSelectionChangePackage: readSpellcastingParentWatchValue(
      values,
      'spellSelectionChangePackage',
      parentPrefix,
    ),
    cantripChangePackage: readSpellcastingParentWatchValue(
      values,
      'cantripChangePackage',
      parentPrefix,
    ),
    spellbookAcquisitionIrregular: readSpellcastingParentWatchValue(
      values,
      'spellbookAcquisitionIrregular',
      parentPrefix,
    ),
    spellbookAcquisitionStarting: readSpellcastingParentWatchValue(
      values,
      'spellbookAcquisitionStarting',
      parentPrefix,
    ),
    spellbookAcquisitionPerLevel: readSpellcastingParentWatchValue(
      values,
      'spellbookAcquisitionPerLevel',
      parentPrefix,
    ),
    spellbookAcquisitionThroughLevel: readSpellcastingParentWatchValue(
      values,
      'spellbookAcquisitionThroughLevel',
      parentPrefix,
    ),
    spellbookAcquisitionCurve: readSpellcastingParentWatchValue(
      values,
      'spellbookAcquisitionCurve',
      parentPrefix,
    ),
  } as ClassFormValues

  return spellcastingFromFormValues(formSlice)
}

export function classSpellcastingPreviewParentDependsOn(
  parentPrefix = CLASS_SPELLCASTING_FEATURE_ROW_PARENT_PREFIX,
): readonly string[] {
  return CLASS_SPELLCASTING_PREVIEW_PARENT_FIELD_KEYS.map((key) => `${parentPrefix}${key}`)
}

export function spellcastingFromFormValues(values: ClassFormValues): Spellcasting | undefined {
  const { grantsCantrips, spellcasting, spellSelectionChangePackage, cantripChangePackage } = values
  if (!hasCompleteSpellcastingCore(values) || !spellcasting) {
    return undefined
  }

  const changePackage = spellSelectionChangePackage ?? 'none'
  const acquisition = resolveSpellbookAcquisitionFromFormValues(values)
  const spellSelection = spellSelectionFromForm({
    model: values.spellSelectionModel,
    changePackage,
    acquisition,
  })

  const result: Spellcasting = {
    slotProgressionId: spellcasting.slotProgressionId!,
    ability: spellcasting.ability!,
    ...(spellSelection ? { spellSelection } : {}),
  }
  applyOptionalSpellcastingFields(result, spellcasting, grantsCantrips)

  const cantripPackage = cantripChangePackage ?? 'none'
  if (grantsCantrips && cantripPackage !== 'none') {
    result.cantripSelection = {
      change: spellChangePolicyFromPackage(cantripPackage),
    }
  }

  return result
}

export const classCreateDefaultValues: Partial<ClassFormRawValues> = {
  hasSpellcasting: false,
  grantsCantrips: false,
  cantripChangePackage: 'none',
  spellbookAcquisitionIrregular: false,
  weaponProficiencyMode: 'categories',
  weaponProficiencyReconciliationPending: false,
  armorProficiencyMode: 'categories',
  proficiencies: {
    savingThrows: [],
    armor: { categories: [], items: [] },
    weapons: { categories: [], items: [] },
    tools: { categories: [], items: [] },
    skills: { items: [] },
  },
  characterCreation: {
    startingEquipment: startingEquipmentEmptyFormValues(),
    proficiencies: {
      skills: { choose: 2, from: [] },
      tools: { choose: 0, poolSource: 'filtered', poolToolCategories: [] },
    },
    abilityScoreOrder: resolveClassAbilityScoreOrder({
      primaryAbilities: [],
    }),
  },
  features: [
    createSubclassChoiceFeature({ classSlug: 'new-class' }),
    ...[4, 8, 12, 16].map((level) => createAsiFeature(level)),
  ].map(featureToFormRow),
}
