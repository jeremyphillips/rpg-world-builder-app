import { createElement } from 'react'
import type {
  VocabularyOptionSetId,
  VocabularyOptionWithUsage,
  VocabularyUsageReference,
} from '@rpg/contracts'
import { CREATURE_TYPE_SET_ID } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { UsageReferencesSection } from '@/lib/usage-references/usage-references-section'

import {
  buildVocabularyEntrySheetFields,
  requireVocabularyEntryFormDefinition,
  vocabularyAvailableFromStatus,
} from '@/features/vocabulary'

import { CreatureTypeMonsterRecommendationsSlot } from '../../components/slots/creature-type-monster-recommendations.slot'
import type { CreatureTypeVocabularySheetFieldCtx } from './creature-type-vocabulary-entry-sheet-fields.lib'

export function buildVocabularyEntrySheetFieldItems(input: {
  setId: VocabularyOptionSetId
  campaignId: string
  groupId: string
  isEdit: boolean
  isPending: boolean
  entry?: VocabularyOptionWithUsage
  usageResolution: boolean
  references: VocabularyUsageReference[]
  creatureType?: Omit<CreatureTypeVocabularySheetFieldCtx, 'currentValues'>
}): FormItem[] {
  requireVocabularyEntryFormDefinition(input.setId)

  const baseFields = buildVocabularyEntrySheetFields({
    groupId: input.groupId,
    pending: input.isPending,
    available: input.entry ? vocabularyAvailableFromStatus(input.entry.status) : true,
  })

  const nameAndDescription = baseFields.slice(0, 2)
  const availability = baseFields.slice(2)

  const creatureTypeBlock: FormItem[] =
    input.setId === CREATURE_TYPE_SET_ID && input.creatureType
      ? [
          {
            kind: 'slot',
            composition: 'content',
            name: 'creatureTypeMonsterRecommendations',
            render: () =>
              createElement(CreatureTypeMonsterRecommendationsSlot, input.creatureType!),
          },
        ]
      : []

  const sheetFields = [...nameAndDescription, ...creatureTypeBlock, ...availability]

  if (!input.isEdit || !input.usageResolution) {
    return sheetFields
  }

  return [
    ...sheetFields,
    {
      kind: 'slot' as const,
      composition: 'content',
      name: 'usageReferences',
      render: () =>
        createElement(UsageReferencesSection, {
          campaignId: input.campaignId,
          references: input.references,
        }),
    },
  ]
}
