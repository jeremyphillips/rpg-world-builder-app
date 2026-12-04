import type { SavingThrowResolution } from '../../../content/lib/resolution/envelope/schema'
import { formatAreaOccupantCreaturePhrase } from '../../../content/lib/resolution/preview/format-target-composition'
import { formatResolutionTargetFromParts } from '../../../content/lib/resolution/preview/format-target'
import { formatAreaGeometry } from '../../../primitives/area-geometry'
import type { Ability } from '../../../vocab/ability'
import { getAbilityLabel } from '../../../vocab/ability'
import type { SaveMethodDcSource } from '../../../content/lib/saving-throw/dc-source-schema'
import type { SpellcastingProfileIndex } from '../../../content/lib/ability-reference'
import { formatSaveDcDisplay, saveDcStatBlockLeadFragment } from '../save-dc/format-save-dc-display'
import type { SaveDcContext } from '../save-dc/resolve-save-dc'
import { formatStatBlockSaveOutcomesProse } from './format-stat-block-save-outcomes'
import {
  statBlockProseSpacing,
  statBlockSaveLead,
  type StatBlockProse,
  type StatBlockProseSegment,
} from '../../prose/stat-block-prose'

export function saveDcLeadParts(
  dcSource: SaveMethodDcSource | undefined,
  context: SaveDcContext,
): { dc?: number; dcText?: string } {
  const display = formatSaveDcDisplay(dcSource, context)
  if (display.kind === 'resolved') {
    return { dc: display.value }
  }
  if (display.kind === 'symbolic' && display.missing === 'proficiency-bonus') {
    return {}
  }
  const fragment = saveDcStatBlockLeadFragment(display)
  if (fragment) return { dcText: fragment }
  return {}
}

export function saveResolutionSelectionPhrase(resolution: SavingThrowResolution): string {
  if (resolution.selectionMode === 'self' && resolution.areaOfEffect) {
    const occupant = formatAreaOccupantCreaturePhrase(resolution.occupantRequirements)
    return `each ${occupant} in a ${formatAreaGeometry(resolution.areaOfEffect, 'stat-block')}`
  }
  if (resolution.selectionMode === 'targets' && resolution.target) {
    const sentence = formatResolutionTargetFromParts(resolution.target)
    if (!sentence) return 'the target'
    return sentence.charAt(0).toLowerCase() + sentence.slice(1)
  }
  return 'the target'
}

export function formatSaveRulesProse(input: {
  resolution: SavingThrowResolution
  abilityScores: Readonly<Partial<Record<Ability, number>>>
  proficiencyBonus: number | undefined
  spellcastingAbilityScore?: number
  profileIndex?: SpellcastingProfileIndex
}): StatBlockProse {
  const { resolution } = input
  const dcSource =
    resolution.method.kind === 'saving-throw' ? resolution.method.dcSource : undefined
  const { dc, dcText } = saveDcLeadParts(dcSource, {
    abilityScores: input.abilityScores,
    proficiencyBonus: input.proficiencyBonus,
    spellcastingAbilityScore: input.spellcastingAbilityScore,
    profileIndex: input.profileIndex,
  })
  const ability =
    resolution.method.kind === 'saving-throw'
      ? getAbilityLabel(resolution.method.ability)
      : 'Saving throw'

  const segments: StatBlockProseSegment[] = [
    ...statBlockSaveLead(ability, dc, saveResolutionSelectionPhrase(resolution), dcText),
  ]

  const outcomeSegments = formatStatBlockSaveOutcomesProse({
    effects: resolution.effects,
    outcomes: resolution.outcomes,
  })
  if (outcomeSegments.length > 0) {
    segments.push(statBlockProseSpacing(), ...outcomeSegments)
  }

  return segments
}
