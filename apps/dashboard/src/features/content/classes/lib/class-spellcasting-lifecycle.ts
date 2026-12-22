import {
  parseSelectNumberInput,
  resolveSlotProgressionForSpellcasting,
  spellcastingGrantingFeatureDefaultName,
  spellcastingGrantingFeatureDisplayName,
  spellcastingGrantingFeatureId,
  usesPactMagicSlotProgression,
  type Ability,
  type ResolvedSpellcastingProgressionConfig,
  type Spellcasting,
} from '@rpg/contracts'

import type { ClassFormValues } from './class-form-fields'
import { featureToFormRow, type FeatureRowForm } from './class-feature-form-fields'
import { isSpellcastingFeatureRow } from './class-feature-authoring'
import { createSpellcastingFeature } from './class-spellcasting-features'

const DEFAULT_SPELLCASTING_ABILITY = 'int' satisfies Ability

export type SpellcastingLifecycleContext = {
  spellcastingProgression?: ResolvedSpellcastingProgressionConfig
}

function resolveCampaignSlotProgression(
  slotProgressionId: string | undefined,
  context: SpellcastingLifecycleContext | undefined,
) {
  if (!slotProgressionId || !context?.spellcastingProgression) return undefined
  return (
    resolveSlotProgressionForSpellcasting({ slotProgressionId }, context.spellcastingProgression) ??
    undefined
  )
}

function usesPactMagicForSpellcastingConfig(
  input: { slotProgressionId?: string },
  context: SpellcastingLifecycleContext | undefined,
): boolean {
  const slotProgression = resolveCampaignSlotProgression(input.slotProgressionId, context)
  if (slotProgression) {
    return usesPactMagicSlotProgression({
      slotProgressionId: input.slotProgressionId,
      slotProgression,
    })
  }
  return usesPactMagicSlotProgression({ slotProgressionId: input.slotProgressionId })
}

export function isSpellcastingGrantingFeatureRow(
  row: Pick<FeatureRowForm, 'kind'> | undefined,
): boolean {
  return isSpellcastingFeatureRow(row)
}

export function findSpellcastingFeatureIndex(rows: FeatureRowForm[] | undefined): number {
  return (rows ?? []).findIndex((row) => isSpellcastingFeatureRow(row))
}

export function resolveSpellcastingFeatureRow(
  rows: FeatureRowForm[] | undefined,
): FeatureRowForm | undefined {
  const index = findSpellcastingFeatureIndex(rows)
  const list = rows ?? []
  return index === -1 ? undefined : list[index]
}

function defaultSlotProgressionId(existing: Spellcasting | undefined, usesPactMagic: boolean) {
  return existing?.slotProgressionId ?? (usesPactMagic ? 'pact-magic' : 'full-caster')
}

function spellcastingConfigFromExisting(
  existing: Spellcasting | undefined,
  usesPactMagic: boolean,
): NonNullable<ClassFormValues['spellcasting']> {
  const slotProgressionId = defaultSlotProgressionId(existing, usesPactMagic)
  const ability = existing?.ability ?? DEFAULT_SPELLCASTING_ABILITY
  if (!existing) return { slotProgressionId, ability }
  return {
    slotProgressionId,
    ability,
    progression: existing.progression,
    requiredGear: existing.requiredGear,
    focusKinds: existing.focusKinds,
    recommendedGear: existing.recommendedGear,
    recommendations: existing.recommendations,
  }
}

function defaultSpellcastingConfig(
  existing?: Spellcasting,
  usesPactMagic?: boolean,
  context?: SpellcastingLifecycleContext,
): NonNullable<ClassFormValues['spellcasting']> {
  const pact =
    usesPactMagic ??
    usesPactMagicForSpellcastingConfig({ slotProgressionId: existing?.slotProgressionId }, context)
  return spellcastingConfigFromExisting(existing, pact)
}

function spellcastingGrantingFeaturePatch(
  slotProgressionId: string,
  context: SpellcastingLifecycleContext | undefined,
) {
  const slotProgression = resolveCampaignSlotProgression(slotProgressionId, context)
  return {
    slotProgressionId,
    slotProgression,
  }
}

/** Aligns the granting feature id (and default name) with the selected slot progression record. */
export function reconcileSpellcastingGrantingFeatureForSlotProgression(
  values: ClassFormValues,
  context?: SpellcastingLifecycleContext,
): Partial<ClassFormValues> | undefined {
  if (!values.hasSpellcasting) return undefined

  const slotProgressionId = values.spellcasting?.slotProgressionId
  if (!slotProgressionId) return undefined

  const featureIndex = findSpellcastingFeatureIndex(values.features)
  if (featureIndex === -1) return undefined

  const row = (values.features ?? [])[featureIndex]
  if (!row) return undefined

  const progressionPatch = spellcastingGrantingFeaturePatch(slotProgressionId, context)
  const nextFeatureId = spellcastingGrantingFeatureId(progressionPatch)
  const nextDefaultName = spellcastingGrantingFeatureDefaultName(progressionPatch)
  const trimmedName = String(row.name ?? '').trim()

  if (row.id === nextFeatureId && trimmedName !== '') return undefined

  const nextFeatures = [...(values.features ?? [])]
  nextFeatures[featureIndex] = {
    ...row,
    id: nextFeatureId,
    name: trimmedName === '' ? nextDefaultName : row.name,
  }

  return { features: nextFeatures }
}

/** Four-way toggle ON reconciliation — never overwrites existing config or spellcasting feature. */
export function reconcileSpellcastingOnEnable(
  values: ClassFormValues,
  context?: SpellcastingLifecycleContext,
): Partial<ClassFormValues> {
  const existingFeature = resolveSpellcastingFeatureRow(values.features)
  const existingConfig = values.spellcasting
  const usesPactMagic = existingConfig?.slotProgressionId
    ? usesPactMagicForSpellcastingConfig(
        { slotProgressionId: existingConfig.slotProgressionId },
        context,
      )
    : existingFeature?.id === 'pact-magic'

  const nextFeatures = [...(values.features ?? [])]
  if (!existingFeature) {
    const slotProgressionId = existingConfig?.slotProgressionId
    const progressionPatch = slotProgressionId
      ? spellcastingGrantingFeaturePatch(slotProgressionId, context)
      : {}
    nextFeatures.push(
      featureToFormRow(
        createSpellcastingFeature({
          level: 1,
          slotProgressionId,
          slotProgression: progressionPatch.slotProgression,
        }),
      ),
    )
  }

  const nextSpellcasting =
    existingConfig ?? defaultSpellcastingConfig(undefined, usesPactMagic, context)

  return {
    hasSpellcasting: true,
    features: nextFeatures,
    spellcasting: nextSpellcasting,
    grantsCantrips: nextSpellcasting.progression?.cantrips !== undefined,
    spellSelectionModel: values.spellSelectionModel ?? 'limitedRepertoire',
    spellSelectionChangePackage: values.spellSelectionChangePackage ?? 'levelUp:1',
  }
}

/** Removes spellcasting config and the dedicated spellcasting feature from form values. */
export function removeSpellcastingFromFormValues(
  values: ClassFormValues,
): Partial<ClassFormValues> {
  const existingFeatures = values.features ?? []
  const featureIndex = findSpellcastingFeatureIndex(existingFeatures)
  const nextFeatures =
    featureIndex === -1
      ? existingFeatures
      : existingFeatures.filter((_, index) => index !== featureIndex)

  return {
    hasSpellcasting: false,
    features: nextFeatures,
    spellcasting: undefined,
    grantsCantrips: false,
    spellSelectionModel: undefined,
    spellSelectionChangePackage: undefined,
    spellbookAcquisitionIrregular: false,
    spellbookAcquisitionStarting: undefined,
    spellbookAcquisitionPerLevel: undefined,
    spellbookAcquisitionThroughLevel: undefined,
    spellbookAcquisitionCurve: undefined,
  }
}

export function spellcastingFeatureSummaryFromRows(
  rows: FeatureRowForm[] | undefined,
): { name: string; level: number; index: number } | undefined {
  const list = rows ?? []
  const index = findSpellcastingFeatureIndex(list)
  if (index === -1) return undefined
  const row = list[index]!
  const level = parseSelectNumberInput(row.level)
  if (level === undefined) return undefined
  return {
    name: spellcastingGrantingFeatureDisplayName({
      name: row.name,
      featureId: row.id,
    }),
    level,
    index,
  }
}

export function resolveSpellcastingGrantingFeatureRow(
  rows: FeatureRowForm[] | undefined,
): FeatureRowForm | undefined {
  return resolveSpellcastingFeatureRow(rows)
}
