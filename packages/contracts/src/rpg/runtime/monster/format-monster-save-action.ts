import type { MonsterAction } from '../../content/monster/action/index'
import { formatAreaOccupantCreaturePhrase } from '../../content/lib/resolution/format-target-composition'
import { formatResolutionTargetFromParts } from '../../content/lib/resolution/format-target'
import { formatAreaGeometry } from '../../primitives/area-geometry'
import { limitedUseSchema } from '../../primitives/limited-use'
import type { Ability } from '../../vocab/ability'
import { getAbilityLabel } from '../../vocab/ability'
import type { SaveMethodDcSource } from '../../content/lib/saving-throw/schema'
import type { SpellCastingSections } from '../../content/monster/spellcasting/spell-casting-source'
import {
  formatSaveDcDisplay,
  saveDcStatBlockLeadFragment,
} from '../creature/format-save-dc-display'
import type { SaveDcContext } from '../creature/resolve-save-dc'
import { formatStatBlockSaveOutcomesProse } from './format-stat-block-save-outcomes'
import {
  joinStatBlockProseParagraph,
  statBlockProseSpacing,
  statBlockSaveLead,
  type StatBlockProse,
  type StatBlockProseSegment,
} from '../prose/stat-block-prose'
import { formatMonsterLimitedUseHeading } from './spell-entry-presentation'

type SaveAction = Extract<MonsterAction, { kind: 'save' }>

function saveDcLeadParts(
  dcSource: SaveMethodDcSource | undefined,
  context: SaveDcContext,
): { dc?: number; dcText?: string } {
  const display = formatSaveDcDisplay(dcSource, context)
  if (display.kind === 'resolved') return { dc: display.value }
  const dcText = saveDcStatBlockLeadFragment(display)
  if (dcText) return { dcText }
  return {}
}

function selectionPhrase(action: SaveAction): string {
  const resolution = action.resolution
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

function formatMonsterSaveActionProse(args: {
  action: SaveAction
  abilityScores: Record<Ability, number>
  proficiencyBonus: number | undefined
  spellcastingAbilityScore?: number
  spellcastingSections?: SpellCastingSections
}): StatBlockProse {
  const { action } = args
  const resolution = action.resolution
  const dcSource =
    resolution.method.kind === 'saving-throw' ? resolution.method.dcSource : undefined
  const { dc, dcText } = saveDcLeadParts(dcSource, {
    abilityScores: args.abilityScores,
    proficiencyBonus: args.proficiencyBonus,
    spellcastingAbilityScore: args.spellcastingAbilityScore,
    spellcastingSections: args.spellcastingSections,
  })
  const ability =
    resolution.method.kind === 'saving-throw'
      ? getAbilityLabel(resolution.method.ability)
      : 'Saving throw'

  const segments: StatBlockProseSegment[] = [
    ...statBlockSaveLead(ability, dc, selectionPhrase(action), dcText),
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

/** SRD stat-block heading and body for a monster saving-throw action. */
export function formatMonsterSaveAction(args: {
  action: SaveAction
  /** Resolved display name. Limited-use suffix is applied here and nowhere else. */
  name: string
  abilityScores: Record<Ability, number>
  proficiencyBonus: number | undefined
  spellcastingAbilityScore?: number
  spellcastingSections?: SpellCastingSections
}): { heading: string; body: string; bodyProse: StatBlockProse } {
  const limitedUse = limitedUseSchema.safeParse(args.action.limitedUse).data
  const heading = formatMonsterLimitedUseHeading(args.name, limitedUse)
  const bodyProse = formatMonsterSaveActionProse(args)
  return { heading, body: joinStatBlockProseParagraph(bodyProse), bodyProse }
}
