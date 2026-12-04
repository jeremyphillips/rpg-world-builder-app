import { appendMonsterActionSupplementalText } from '../../action/monster-action-supplemental-prose'
import { formatMonsterSaveAction } from '../../presentation/format-monster-save-action'
import { monsterActionSchema } from '../../../../content/monster/action/index'
import { resolveActionDisplayName } from '../../../../content/naming/resolve-action-display-name'
import { resolvedDisplayNameName } from '../../../../primitives/identity/resolved-display-name'
import { getPresetFamily } from '../../../../content/preset-family/mechanical-definition-registry'

import type { BreathPresetId } from '../../../../content/monster/action/presets/save-breath-initialization'
import { BREATH_PRESET_IDS } from '../../../../content/monster/action/presets/save-breath-initialization'

import '../../../../content/mechanical-definition-registrations'

const BREATH_FACING_SCORES = {
  str: 10,
  dex: 10,
  con: 14,
  int: 10,
  wis: 10,
  cha: 10,
} as const

const BREATH_FACING_PROFICIENCY = 2

export const BREATH_PRESET_SAVE_ABILITY: Record<BreathPresetId, 'dex' | 'con' | 'str'> = {
  'fire-breath': 'dex',
  'lightning-breath': 'dex',
  'acid-breath': 'dex',
  'cold-breath': 'con',
  'poison-breath': 'con',
  'steam-breath': 'con',
  'blinding-breath': 'dex',
  'petrifying-breath': 'con',
  'sleep-breath': 'con',
  'paralyzing-breath': 'con',
  'repulsion-breath': 'str',
  'slowing-breath': 'con',
  'weakening-breath': 'str',
}

export const BREATH_TIER_B_PRESET_IDS = ['sleep-breath', 'paralyzing-breath'] as const

export type BreathTierBPresetId = (typeof BREATH_TIER_B_PRESET_IDS)[number]

export function getRegisteredBreathPreset(presetId: BreathPresetId) {
  const family = getPresetFamily('monster-action', 'save', 'breath-weapon')
  const preset = family?.presets.find((row) => row.id === presetId)
  if (!preset) {
    throw new Error(`Missing registered breath preset ${presetId}`)
  }
  return preset
}

export function createRegisteredBreathSaveAction(
  presetId: BreathPresetId,
  options?: { id?: string; name?: string },
) {
  const preset = getRegisteredBreathPreset(presetId)
  const publish = preset.publishConfig as Record<string, unknown>
  return monsterActionSchema.parse({
    id: options?.id ?? presetId,
    kind: 'save',
    familyId: 'breath-weapon',
    recognizedPresetId: presetId,
    ...(options?.name ? { name: options.name } : {}),
    ...publish,
  })
}

export type BreathPresetFacingSnapshot = {
  presetId: BreathPresetId
  action: ReturnType<typeof createRegisteredBreathSaveAction>
  displayName: string
  heading: string
  mechanicalBody: string
  supplementalText: string | undefined
  combinedRulesPlain: string
}

export function snapshotRegisteredBreathPresetFacing(
  presetId: BreathPresetId,
  options?: { name?: string },
): BreathPresetFacingSnapshot {
  const action = createRegisteredBreathSaveAction(presetId, { name: options?.name })
  if (action.kind !== 'save') {
    throw new Error(`Expected save action for breath preset ${presetId}`)
  }
  const displayName =
    options?.name?.trim() ||
    resolvedDisplayNameName(resolveActionDisplayName({ action })) ||
    presetId
  const formatted = formatMonsterSaveAction({
    action,
    name: displayName,
    abilityScores: BREATH_FACING_SCORES,
    proficiencyBonus: BREATH_FACING_PROFICIENCY,
  })
  const heading = formatted.heading
  const supplementalText = action.description?.replace(/<[^>]+>/g, ' ').trim() || undefined
  const combinedRulesPlain = appendMonsterActionSupplementalText(formatted.body, action.description)
  return {
    presetId,
    action,
    displayName,
    heading,
    mechanicalBody: formatted.body,
    supplementalText,
    combinedRulesPlain,
  }
}

/** Key mechanical phrases that must not reappear in Tier B assignment supplemental text. */
export const BREATH_MECHANICAL_CLAUSE_MARKERS = [
  'Saving Throw: DC',
  'First Failure:',
  'Second Failure:',
  'At the end of its next turn, it repeats the saving throw.',
] as const

export function registeredBreathPresetIds(): readonly BreathPresetId[] {
  return BREATH_PRESET_IDS
}
