import type { SavingThrowResolution } from '../../content/lib/resolution/schema'
import { formatAreaOccupantCreaturePhrase } from '../../content/lib/resolution/format-target-composition'
import { formatResolutionTargetFromParts } from '../../content/lib/resolution/format-target'
import { formatAreaGeometry } from '../../primitives/area-geometry'
import type { Ability } from '../../vocab/ability'
import { getAbilityLabel } from '../../vocab/ability'
import type { SaveMethodDcSource } from '../../content/lib/saving-throw/dc-source-schema'
import type { SpellCastingSections } from '../../content/monster/spellcasting/spell-casting-source'
import { formatSaveDcDisplay, saveDcStatBlockLeadFragment } from './format-save-dc-display'
import type { SaveDcContext } from './resolve-save-dc'
import { formatStatBlockSaveOutcomesProse } from '../monster/format-stat-block-save-outcomes'
import {
  joinStatBlockProseParagraph,
  statBlockProseSpacing,
  statBlockSaveLead,
  type StatBlockProse,
  type StatBlockProseSegment,
} from '../prose/stat-block-prose'

function saveDcLeadParts(
  dcSource: SaveMethodDcSource | undefined,
  context: SaveDcContext,
): { dc?: number; dcText?: string } {
  const display = formatSaveDcDisplay(dcSource, context)
  if (display.kind === 'resolved') {
    return { dc: display.value }
  }
  const fragment = saveDcStatBlockLeadFragment(display)
  if (fragment) return { dcText: fragment }
  return {}
}

function selectionPhrase(resolution: SavingThrowResolution): string {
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

export function formatSaveContentTraitRulesProse(input: {
  resolution: SavingThrowResolution
  abilityScores: Readonly<Partial<Record<Ability, number>>>
  proficiencyBonus: number | undefined
  spellcastingAbilityScore?: number
  spellcastingSections?: SpellCastingSections
}): StatBlockProse {
  const { resolution } = input
  const dcSource =
    resolution.method.kind === 'saving-throw' ? resolution.method.dcSource : undefined
  const { dc, dcText } = saveDcLeadParts(dcSource, {
    abilityScores: input.abilityScores,
    proficiencyBonus: input.proficiencyBonus,
    spellcastingAbilityScore: input.spellcastingAbilityScore,
    spellcastingSections: input.spellcastingSections,
  })
  const ability =
    resolution.method.kind === 'saving-throw'
      ? getAbilityLabel(resolution.method.ability)
      : 'Saving throw'

  const segments: StatBlockProseSegment[] = [
    ...statBlockSaveLead(ability, dc, selectionPhrase(resolution), dcText),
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

export function formatSaveContentTraitRulesText(input: {
  resolution: SavingThrowResolution
  context: SaveDcContext
}): string {
  return joinStatBlockProseParagraph(
    formatSaveContentTraitRulesProse({
      resolution: input.resolution,
      abilityScores: input.context.abilityScores ?? {},
      proficiencyBonus: input.context.proficiencyBonus,
      spellcastingAbilityScore: input.context.spellcastingAbilityScore,
      spellcastingSections: input.context.spellcastingSections,
    }),
  )
}
