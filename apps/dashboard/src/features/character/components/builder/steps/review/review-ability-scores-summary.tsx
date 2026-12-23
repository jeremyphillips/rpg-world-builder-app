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

export type ReviewAbilityScoresSummaryProps = {
  context: CharacterBuildContext
  draft: CharacterBuilderDraft
}

export function ReviewAbilityScoresSummary({ context, draft }: ReviewAbilityScoresSummaryProps) {
  const breakdown = useMemo(() => {
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    return resolveBuilderAbilityScoreBreakdown(draft, catalogIndex, context)
  }, [context, draft])

  const hasAnyScore = ABILITY_IDS.some((ability) => breakdown.effective[ability] !== undefined)
  if (!hasAnyScore) return null

  return (
    <div className="space-y-2">
      <Text as="p" variant="body" className="font-medium">
        Ability scores
      </Text>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ABILITY_IDS.map((ability) => {
          const effective = breakdown.effective[ability]
          const base = breakdown.base[ability]
          const bonus = breakdown.bonusByAbility[ability] ?? 0
          if (effective === undefined) return null
          return (
            <div key={ability} className="dash-builder-stat dash-builder-stat--compact">
              <dt className="text-style-caption">{ABILITY_ENTRIES[ability].label}</dt>
              <dd className="text-style-label">
                {String(effective)}
                {bonus > 0 && base !== undefined ? (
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
