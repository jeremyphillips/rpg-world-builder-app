import type { ButtonDropdownItem } from '@rpg/ui'
import {
  CREATURE_TRAIT_GROUPS,
  creatureTraitTemplateOccurrenceMessage,
  listRegisteredDefinitions,
  getCreatureTraitGroupEntry,
  getCreatureTraitSearchTerms,
  getCreatureTraitTemplate,
  getCreatureTraitVocabularyEntry,
  getRegisteredPresetFamilyHandle,
  getRegisteredPresetFamilyRegistration,
  type CreatureTraitVocabularyId,
} from '@rpg/contracts'

import {
  buildPresetFamilyNestedOption,
  parseFamilyAcquisitionItemId,
  type AcquisitionFamilyOption,
  type AcquisitionMenuOption,
  resolveAcquisitionAvailability,
  toAcquisitionDropdownItems,
} from '../../../lib/acquisition'
import { CREATURE_TRAIT_CUSTOM_DESCRIPTION } from '../../../lib/creature-traits/creature-trait-custom-description'
import {
  CREATURE_TRAIT_CUSTOM_ITEM_ID,
  CREATURE_TRAIT_SAVE_ITEM_ID,
} from '../../../lib/creature-traits/creature-trait-add-menu'

export const MONSTER_TRAIT_CUSTOM_ID = CREATURE_TRAIT_CUSTOM_ITEM_ID

const TEMPLATE_GROUP_ID = 'templates'

export const MONSTER_TRAIT_ACQUISITION_GROUPS = [
  { id: TEMPLATE_GROUP_ID, label: 'Templates' },
  ...CREATURE_TRAIT_GROUPS.map((id) => ({
    id,
    label: getCreatureTraitGroupEntry(id)?.label ?? id,
  })),
]

export type MonsterTraitAcquisitionGroupId =
  | (typeof CREATURE_TRAIT_GROUPS)[number]
  | typeof TEMPLATE_GROUP_ID

export type MonsterTraitAcquisitionChoice =
  | { type: 'preset'; presetId: CreatureTraitVocabularyId }
  | { type: 'family'; acquisitionId: string }
  | { type: 'custom' }
  | { type: 'save' }

export function parseMonsterTraitAcquisitionId(
  id: string,
): MonsterTraitAcquisitionChoice | undefined {
  if (id === MONSTER_TRAIT_CUSTOM_ID) return { type: 'custom' }
  if (id === CREATURE_TRAIT_SAVE_ITEM_ID) return { type: 'save' }
  if (parseFamilyAcquisitionItemId(id)) return { type: 'family', acquisitionId: id }
  if (id.startsWith('preset:')) {
    const presetId = id.slice('preset:'.length)
    if (!getCreatureTraitVocabularyEntry(presetId)) return undefined
    return { type: 'preset', presetId: presetId as CreatureTraitVocabularyId }
  }
  return undefined
}

function templateAcquisitionDescription(templateId: string, fallback: string): string {
  const vocabulary = getCreatureTraitVocabularyEntry(templateId as CreatureTraitVocabularyId)
  return vocabulary?.description ?? fallback
}

function templateOccurrenceTaken(
  traits: readonly { templateId?: string; familyId?: string }[],
  templateId: string,
): boolean {
  if (templateId === 'light-sensitivity') {
    return traits.some(
      (trait) => trait.templateId === 'light-sensitivity' || trait.familyId === 'light-sensitivity',
    )
  }
  return traits.some((trait) => trait.templateId === templateId)
}

export function monsterTraitTemplateAcquisitionOptions(
  templateIds: readonly string[],
  traits: readonly { templateId?: string; familyId?: string }[],
): AcquisitionMenuOption[] {
  return templateIds.flatMap((templateId): AcquisitionMenuOption[] => {
    const template = getCreatureTraitTemplate(templateId)
    if (!template) return []
    const occurrenceMessage = templateOccurrenceTaken(traits, templateId)
      ? creatureTraitTemplateOccurrenceMessage(template.label)
      : undefined
    const availability = resolveAcquisitionAvailability({
      occurrence: occurrenceMessage ? { message: occurrenceMessage } : undefined,
    })
    if (templateId === 'light-sensitivity') {
      const lightSensitivityFamily = getRegisteredPresetFamilyHandle('light-sensitivity')
      if (!lightSensitivityFamily) return []
      return [
        buildPresetFamilyNestedOption({
          family: lightSensitivityFamily,
          groupId: TEMPLATE_GROUP_ID,
          presetIds: ['light-sensitivity', 'sunlight-sensitivity', 'sunlight-weakness'],
          availability,
        }),
      ]
    }
    return [
      {
        id: `template:${templateId}`,
        label: template.label,
        groupId: TEMPLATE_GROUP_ID,
        description: {
          status: 'ready',
          text: templateAcquisitionDescription(templateId, template.description),
        },
        search: { includeSupporting: false as const },
        searchTerms: getCreatureTraitSearchTerms(templateId),
        availability,
      },
    ]
  })
}

function monsterTraitFamilyAcquisitionOption(input: {
  definitionId: string
  traits: readonly { id: string; definitionId?: string; familyId?: string }[]
}): AcquisitionFamilyOption | undefined {
  const familyRegistration = getRegisteredPresetFamilyRegistration(input.definitionId)
  const family = getRegisteredPresetFamilyHandle(input.definitionId)
  if (!familyRegistration || !family) return undefined
  const entry = getCreatureTraitVocabularyEntry(input.definitionId)
  const label = family.label
  const occurrenceMessage = input.traits.some(
    (trait) => trait.definitionId === input.definitionId || trait.familyId === input.definitionId,
  )
    ? creatureTraitTemplateOccurrenceMessage(label)
    : undefined
  const availability = resolveAcquisitionAvailability({
    occurrence: occurrenceMessage ? { message: occurrenceMessage } : undefined,
  })
  return buildPresetFamilyNestedOption({
    family,
    groupId: entry?.group ?? 'combat',
    presetIds: familyRegistration.presets.map((row) => row.id),
    availability,
  })
}

export function monsterTraitPresetAcquisitionOptions(input: {
  traits: readonly { id: string; definitionId?: string; familyId?: string }[]
}): AcquisitionMenuOption[] {
  const existingByPreset = new Map<string, string>()
  for (const trait of input.traits) {
    if (trait.definitionId) existingByPreset.set(trait.definitionId, trait.id)
  }

  const definitions = listRegisteredDefinitions({
    namespace: 'creature-trait',
    host: 'monster',
  }).filter((definition) => definition.acquisitionTarget.definition === 'monster-trait')

  return definitions
    .map((definition): AcquisitionMenuOption => {
      const familyOption = monsterTraitFamilyAcquisitionOption({
        definitionId: definition.definitionId,
        traits: input.traits,
      })
      if (familyOption) return familyOption

      const presetId = definition.definitionId
      const entry = getCreatureTraitVocabularyEntry(presetId)
      const label = definition.label
      const occurrenceMessage = existingByPreset.has(presetId)
        ? creatureTraitTemplateOccurrenceMessage(label)
        : undefined
      return {
        id: `preset:${presetId}`,
        label,
        groupId: entry?.group ?? 'combat',
        description: {
          status: 'ready' as const,
          text: entry?.description ?? '',
        },
        search: { includeSupporting: false as const },
        searchTerms: getCreatureTraitSearchTerms(presetId),
        availability: resolveAcquisitionAvailability({
          occurrence: occurrenceMessage ? { message: occurrenceMessage } : undefined,
        }),
      }
    })
    .sort((left, right) => {
      const leftLabel = 'kind' in left && left.kind === 'family' ? left.label : left.label
      const rightLabel = 'kind' in right && right.kind === 'family' ? right.label : right.label
      return leftLabel.localeCompare(rightLabel)
    })
}

export function monsterTraitAcquisitionOptions(input: {
  traits: readonly { id: string; definitionId?: string; templateId?: string }[]
  templateIds: readonly string[]
}): AcquisitionMenuOption[] {
  return [
    ...monsterTraitTemplateAcquisitionOptions(input.templateIds, input.traits),
    ...monsterTraitPresetAcquisitionOptions({ traits: input.traits }),
    {
      id: MONSTER_TRAIT_CUSTOM_ID,
      label: 'Custom trait',
      groupId: 'general',
      description: { status: 'ready', text: CREATURE_TRAIT_CUSTOM_DESCRIPTION },
      availability: { status: 'available' },
    },
    {
      id: CREATURE_TRAIT_SAVE_ITEM_ID,
      label: 'Saving throw',
      groupId: 'general',
      description: {
        status: 'ready',
        text: 'Structured saving throw with damage, conditions, and repeat saves.',
      },
      availability: { status: 'available' },
    },
  ]
}

export function monsterTraitAcquisitionDropdownItems(
  input: Parameters<typeof monsterTraitAcquisitionOptions>[0],
): ButtonDropdownItem[] {
  return toAcquisitionDropdownItems(monsterTraitAcquisitionOptions(input))
}
