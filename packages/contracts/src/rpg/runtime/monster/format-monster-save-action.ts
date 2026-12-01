import type { MonsterAction } from '../../content/monster/action/index'
import { formatAreaOccupantCreaturePhrase } from '../../content/lib/resolution/format-target-composition'
import { formatResolutionTargetFromParts } from '../../content/lib/resolution/format-target'
import { formatAreaGeometry } from '../../primitives/area-geometry'
import { limitedUseSchema } from '../../primitives/limited-use'
import type { Ability } from '../../vocab/ability'
import { getAbilityLabel } from '../../vocab/ability'
import { abilitySaveDcValue } from '../creature/ability-save-dc-value'
import { abilitySaveDc } from '../creature/spell-dc'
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

function saveDc(args: {
  action: SaveAction
  abilityScores: Record<Ability, number>
  proficiencyBonus: number | undefined
  spellcastingAbilityScore?: number
}): number | undefined {
  const source = args.action.dcSource
  if (!source) return undefined
  if (source.kind === 'spellcasting') {
    if (args.spellcastingAbilityScore === undefined) return undefined
    if (args.proficiencyBonus === undefined) return undefined
    return abilitySaveDc(args.spellcastingAbilityScore, args.proficiencyBonus)
  }
  const score = args.abilityScores[source.ability]
  if (score === undefined) return undefined
  const proficient = source.proficient === true
  if (!proficient) {
    return abilitySaveDcValue({
      abilityScore: score,
      proficiency: { applies: false },
    })
  }
  if (args.proficiencyBonus === undefined) return undefined
  return abilitySaveDc(score, args.proficiencyBonus)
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
}): StatBlockProse {
  const { action } = args
  const resolution = action.resolution
  const dc = saveDc(args)
  const ability =
    resolution.method.kind === 'saving-throw'
      ? getAbilityLabel(resolution.method.ability)
      : 'Saving throw'

  const segments: StatBlockProseSegment[] = [
    ...statBlockSaveLead(ability, dc, selectionPhrase(action)),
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
}): { heading: string; body: string; bodyProse: StatBlockProse } {
  const limitedUse = limitedUseSchema.safeParse(args.action.limitedUse).data
  const heading = formatMonsterLimitedUseHeading(args.name, limitedUse)
  const bodyProse = formatMonsterSaveActionProse(args)
  return { heading, body: joinStatBlockProseParagraph(bodyProse), bodyProse }
}
