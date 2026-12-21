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
    const currentValues = {
      languageAffinities: watched?.languageAffinities ?? [],
      monsterRecommendations: watched?.monsterRecommendations ?? {
        alignments: [],
        sizeIds: [],
        senseIds: [],
        skillRefs: [],
        breathWeaponRecommended: false,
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

  return <FormItems items={fields} />
}
