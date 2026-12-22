import { useMemo } from 'react'
import { useWatch } from 'react-hook-form'
import { FormItems } from '@rpg/ui/form'

import type { CreatureTypeVocabularyEntrySheetFormValues } from '@/features/vocabulary/lib/creature-type-vocabulary-entry-form.lib'

import {
  buildCreatureTypeMonsterRecommendationsGroup,
  type CreatureTypeVocabularySheetFieldCtx,
} from '../../lib/vocabulary/creature-type-vocabulary-entry-sheet-fields.lib'

export function CreatureTypeMonsterRecommendationsSlot(
  ctx: Omit<CreatureTypeVocabularySheetFieldCtx, 'currentValues'>,
) {
  const watched = useWatch<CreatureTypeVocabularyEntrySheetFormValues>()
  const fields = useMemo(() => {
    const recommendations = watched?.monsterRecommendations
    const currentValues = {
      languageAffinities: watched?.languageAffinities ?? [],
      monsterRecommendations: {
        alignments: recommendations?.alignments ?? [],
        sizeIds: recommendations?.sizeIds ?? [],
        senseIds: recommendations?.senseIds ?? [],
        skillRefs: recommendations?.skillRefs ?? [],
        breathWeaponRecommended: recommendations?.breathWeaponRecommended ?? false,
      },
    }
    return [
      buildCreatureTypeMonsterRecommendationsGroup({
        ...ctx,
        currentValues,
        commands: ctx.commandsRef.current,
      }),
    ]
  }, [ctx, watched])

  return <FormItems idPrefix="creature-type-monster-recommendations" items={fields} />
}
