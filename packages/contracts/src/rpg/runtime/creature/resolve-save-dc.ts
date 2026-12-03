import type { Ability } from '../../vocab/ability'
import {
  resolveAbilityReference,
  type SpellcastingProfileIndex,
} from '../../content/lib/ability-reference'
import type { SaveMethodDcSource } from '../../content/lib/saving-throw/schema'
import {
  spellcastingProfileIndex,
  type SpellCastingSections,
} from '../../content/monster/spellcasting/spell-casting-source'
import {
  resolveAbilityPreview,
  type AbilityPreviewMissing,
  type AbilityPreviewResult,
} from './resolve-ability-preview'

export type SaveDcContext = {
  abilityScores?: Readonly<Partial<Record<Ability, number>>>
  proficiencyBonus?: number
  /** External caster spell save DC only (`dcSource.kind === 'caster'`). */
  spellcastingAbilityScore?: number
  spellcastingSections?: SpellCastingSections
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

function resolveProfileIndex(context: SaveDcContext): SpellcastingProfileIndex | undefined {
  if (context.profileIndex) return context.profileIndex
  if (context.spellcastingSections) return spellcastingProfileIndex(context.spellcastingSections)
  return undefined
}

function governingAbility(
  reference: Extract<SaveMethodDcSource, { kind: 'ability' }>['reference'],
  context: SaveDcContext,
): Ability | undefined {
  if (reference.kind === 'ability') return reference.ability
  const index = resolveProfileIndex(context)
  if (!index) return undefined
  return resolveAbilityReference(reference, index)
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

  const ability = governingAbility(dcSource.reference, context)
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
