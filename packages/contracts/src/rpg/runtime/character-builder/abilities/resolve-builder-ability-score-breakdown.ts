import { ABILITY_IDS, type Ability } from '../../../vocab/ability'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import { collectActiveCharacterGrants } from '../resolvers/grants/collect-active-character-grants'
import { resolveOrderedFeatPicks } from '../resolvers/feats/resolve-ordered-feat-picks'
import { resolveEffectiveAbilityScores } from './resolve-effective-ability-scores'

export type BuilderAbilityScoreBreakdown = {
  base: Partial<Record<Ability, number>>
  effective: Partial<Record<Ability, number>>
  /** Positive total applied from feat picks (effective minus base). */
  bonusByAbility: Partial<Record<Ability, number>>
}

export function resolveBuilderAbilityScoreBreakdown(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  context: CharacterBuildContext,
): BuilderAbilityScoreBreakdown {
  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined
  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext: context,
  })
  const featOccurrences = cohort.filter(
    (row) => row.grant.kind === 'featChoice' || row.grant.kind === 'exclusiveGrantChoice',
  )
  const orderedPicks = resolveOrderedFeatPicks(draft, catalogIndex, featOccurrences)

  const base: Partial<Record<Ability, number>> = {}
  for (const ability of ABILITY_IDS) {
    const value = draft.abilities.scores?.[ability]
    if (value !== undefined) base[ability] = value
  }

  const effective = resolveEffectiveAbilityScores({
    draft,
    featConfigurations: draft.featConfigurations ?? {},
    orderedFeatIds: orderedPicks.map((pick) => ({
      occurrenceKey: pick.occurrenceKey,
      featId: pick.featId,
    })),
    featsById: catalogIndex.featsById,
  })

  const bonusByAbility: Partial<Record<Ability, number>> = {}
  for (const ability of ABILITY_IDS) {
    const baseScore = base[ability]
    const effectiveScore = effective[ability]
    if (baseScore === undefined || effectiveScore === undefined) continue
    const bonus = effectiveScore - baseScore
    if (bonus > 0) bonusByAbility[ability] = bonus
  }

  return { base, effective, bonusByAbility }
}
