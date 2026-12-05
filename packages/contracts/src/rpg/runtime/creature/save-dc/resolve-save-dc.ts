import type { SaveMethodDcSource } from '../../../content/lib/saving-throw/schema'
import type { SpellcastingProfileIndex } from '../../../content/lib/ability-reference'
import type { Ability } from '../../../vocab/ability'

import {
  resolveAbilityPreview,
  type AbilityPreviewMissing,
  type AbilityPreviewResult,
} from '../ability/resolve-ability-preview'
import { governingAbilityForSaveDcSource } from './spellcasting-profile-index'

export type SaveDcContext = {
  abilityScores?: Readonly<Partial<Record<Ability, number>>>
  proficiencyBonus?: number
  /** External caster spell save DC only (`dcSource.kind === 'caster'`). */
  spellcastingAbilityScore?: number
  profileIndex?: SpellcastingProfileIndex
}

export type SaveDcResult =
  | { status: 'resolved'; value: number }
  | { status: 'incomplete'; missing: AbilityPreviewMissing | 'spellcasting-reference' }

function fromAbilityPreview(preview: AbilityPreviewResult): SaveDcResult {
  if (preview.status === 'resolved') {
    return { status: 'resolved', value: preview.value }
  }
  return { status: 'incomplete', missing: preview.missing }
}

/** Computes an authoring-time save DC from a canonical `method.dcSource`. */
export function resolveSaveDc(
  dcSource: SaveMethodDcSource | undefined,
  context: SaveDcContext,
): SaveDcResult | undefined {
  if (!dcSource) return undefined

  if (dcSource.kind === 'fixed') {
    return { status: 'resolved', value: dcSource.dc }
  }

  if (dcSource.kind === 'caster') {
    const score = context.spellcastingAbilityScore
    if (score === undefined || !Number.isFinite(score)) {
      return { status: 'incomplete', missing: 'spellcasting-reference' }
    }
    return fromAbilityPreview(
      resolveAbilityPreview('spell-save-dc', {
        abilityScore: score,
        proficiencyBonus: context.proficiencyBonus,
      }),
    )
  }

  const ability = governingAbilityForSaveDcSource(dcSource, context)
  if (!ability) {
    return { status: 'incomplete', missing: 'spellcasting-reference' }
  }
  const abilityScore = context.abilityScores?.[ability]
  return fromAbilityPreview(
    resolveAbilityPreview('ability-save-dc', {
      abilityScore,
      proficiencyBonus: context.proficiencyBonus,
      proficient: dcSource.proficient,
    }),
  )
}
