import { createElement } from 'react'
import type {
  VocabularyOptionSetId,
  VocabularyOptionWithUsage,
  VocabularyUsageReference,
} from '@rpg/contracts'
import { CREATURE_TYPE_SET_ID } from '@rpg/contracts'
import type { FormItem, GroupFieldItem } from '@rpg/ui/form'

import { UsageReferencesSection } from '@/lib/usage-references/usage-references-section'

import {
  buildVocabularyEntrySheetFields,
  requireVocabularyEntryFormDefinition,
  vocabularyAvailableFromStatus,
} from '@/features/vocabulary'

import { CreatureTypeMonsterRecommendationsSlot } from '../../components/slots/creature-type-monster-recommendations.slot'
import type { CreatureTypeVocabularySheetFieldCtx } from './creature-type-vocabulary-entry-sheet-fields.lib'

function identityLeafFieldsWithoutChrome(fields: FormItem[]): GroupFieldItem[] {
  return fields.map((field) => ({
    ...field,
    chrome: { variant: 'none' as const },
  })) as GroupFieldItem[]
}

function nestCampaignAvailabilityWithoutContainer(availability: FormItem[]): GroupFieldItem[] {
  return availability.map((field) =>
    'kind' in field && field.kind === 'group'
      ? { ...field, fieldChrome: { variant: 'none' as const } }
      : field,
  ) as GroupFieldItem[]
}

function buildCreatureTypeIdentityContainer(
  nameAndDescription: FormItem[],
  availability: FormItem[],
): FormItem {
  return {
    kind: 'group',
    fieldChrome: { variant: 'container' },
    fields: [
      ...identityLeafFieldsWithoutChrome(nameAndDescription),
      ...nestCampaignAvailabilityWithoutContainer(availability),
    ],
  }
}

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

  const isCreatureTypeSheet = input.setId === CREATURE_TYPE_SET_ID && input.creatureType != null

  const sheetFields: FormItem[] = isCreatureTypeSheet
    ? [buildCreatureTypeIdentityContainer(nameAndDescription, availability), ...creatureTypeBlock]
    : [...nameAndDescription, ...availability, ...creatureTypeBlock]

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
