import { useMemo } from 'react'

import {
  ABILITY_ENTRIES,
  ABILITY_IDS,
  indexCharacterBuildCatalog,
  resolveBuilderAbilityScoreBreakdown,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
} from '@rpg/contracts'
import { Text } from '@rpg/ui'

import { formatPreviewSignedNumber } from '../../../../lib/builder-preview/character-builder-preview-panel.lib'

export type FeatAbilityScoreAdjustmentsProps = {
  context: CharacterBuildContext
  draft: CharacterBuilderDraft
}

/** Read-only effective totals when feat picks adjust ability scores. */
export function FeatAbilityScoreAdjustments({ context, draft }: FeatAbilityScoreAdjustmentsProps) {
  const breakdown = useMemo(() => {
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    return resolveBuilderAbilityScoreBreakdown(draft, catalogIndex, context)
  }, [context, draft])

  const adjustedAbilities = ABILITY_IDS.filter(
    (ability) => (breakdown.bonusByAbility[ability] ?? 0) > 0,
  )

  if (adjustedAbilities.length === 0) return null

  return (
    <div className="space-y-2 rounded-md border border-border/60 p-4">
      <Text as="p" variant="label">
        Effective ability scores
      </Text>
      <Text as="p" variant="muted">
        Feat increases apply on top of your base assignment below. Edit base scores here; feat
        bonuses are applied automatically.
      </Text>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {adjustedAbilities.map((ability) => {
          const base = breakdown.base[ability]
          const bonus = breakdown.bonusByAbility[ability] ?? 0
          const effective = breakdown.effective[ability]
          return (
            <div key={ability} className="dash-builder-stat dash-builder-stat--compact">
              <dt className="text-style-caption">{ABILITY_ENTRIES[ability].label}</dt>
              <dd className="text-style-label">
                {effective !== undefined ? String(effective) : '—'}
                {base !== undefined && bonus > 0 ? (
                  <span className="text-muted-foreground">
                    {' '}
                    (base {base}, {formatPreviewSignedNumber(bonus)})
                  </span>
                ) : null}
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
