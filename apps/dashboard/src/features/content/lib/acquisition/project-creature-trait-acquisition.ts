import {
  CREATURE_TRAIT_GROUPS,
  creatureTraitTemplateOccurrenceMessage,
  creatureTraitTemplateSenseId,
  DUPLICATE_SPECIES_SENSE_TRAIT_MESSAGE,
  getCreatureTraitGroupEntry,
  getCreatureTraitSearchTerms,
  getCreatureTraitTemplate,
  getCreatureTraitVocabularyEntry,
  getPresetFamilyOffer,
  getPresetFamily,
  listCreatureTraitTemplatesForRuleset,
  listRegisteredDefinitions,
  SENSES_ACQUISITION_NAVIGATION_GROUP,
  type CreatureTraitVocabularyId,
  type ContentTrait,
  type MonsterTrait,
} from '@rpg/contracts'

import type { LabelDescriptionActiveVocabulary } from '@/features/vocabulary'

import type { AcquisitionMenuOption, AcquisitionOption } from './acquisition.types'
import {
  buildPresetFamilyNestedOption,
  buildPresetFamilyZeroPresetLeaf,
  rollupPresetFamilyParentAvailability,
} from './preset-family-acquisition.lib'
import { CREATURE_TRAIT_CUSTOM_DESCRIPTION } from '../creature-traits/creature-trait-custom-description'
import {
  CREATURE_TRAIT_CUSTOM_ITEM_ID,
  CREATURE_TRAIT_SAVE_ITEM_ID,
} from '../creature-traits/creature-trait-add-menu'
import { resolveAcquisitionAvailability } from './resolve-acquisition-availability'

const TEMPLATES_GROUP_ID = 'templates'
const SENSES_GROUP_ID = 'senses'
const CUSTOM_GROUP_ID = 'custom'
const GENERAL_GROUP_ID = 'general'

export type CreatureTraitAcquisitionHost = 'species' | 'monster'

export type CreatureTraitAcquisitionExistingRow = {
  id?: string
  templateId?: string
  definitionId?: string
  familyId?: string
  damageTypeId?: string
  recognizedPresetId?: string
}

export type CreatureTraitAcquisitionProjection = {
  items: AcquisitionMenuOption[]
  groups: readonly { id: string; label: string }[]
}

export const SPECIES_TRAIT_ACQUISITION_GROUPS = [
  { id: TEMPLATES_GROUP_ID, label: 'Templates' },
  { id: SENSES_GROUP_ID, label: '' },
  { id: CUSTOM_GROUP_ID, label: 'Custom' },
] as const

export const MONSTER_TRAIT_TEMPLATE_GROUP = { id: TEMPLATES_GROUP_ID, label: 'Templates' } as const

export const SPECIES_SENSE_VOCABULARY_READINESS_MESSAGE = 'Sense vocabulary is not ready.'
export const SPECIES_SENSE_MISSING_DESCRIPTION_MESSAGE = 'This sense has no vocabulary description.'

type ProjectCreatureTraitAcquisitionInput = {
  host: CreatureTraitAcquisitionHost
  rulesetId: string
  traits: readonly CreatureTraitAcquisitionExistingRow[]
  senseVocabulary?: LabelDescriptionActiveVocabulary
  senseVocabularyStatus?: 'pending' | 'error' | 'ready'
}

function senseIdInTraitRow(trait: CreatureTraitAcquisitionExistingRow): string | undefined {
  if (trait.templateId) return creatureTraitTemplateSenseId(trait.templateId)
  return undefined
}

function existingTraitIndexForSenseTemplate(
  traits: readonly CreatureTraitAcquisitionExistingRow[],
  templateId: string,
): number {
  const senseId = creatureTraitTemplateSenseId(templateId)
  if (!senseId) return -1
  return traits.findIndex((trait) => senseIdInTraitRow(trait) === senseId)
}

function templateOccurrenceTaken(
  traits: readonly CreatureTraitAcquisitionExistingRow[],
  templateId: string,
): boolean {
  return traits.some((trait) => trait.templateId === templateId)
}

function monsterDefinitionOccurrenceTaken(
  traits: readonly CreatureTraitAcquisitionExistingRow[],
  definitionId: string,
): boolean {
  if (definitionId === 'damage-absorption') return false
  return traits.some(
    (trait) => trait.definitionId === definitionId || trait.familyId === definitionId,
  )
}

function damageTypeIdsOnMonster(
  traits: readonly CreatureTraitAcquisitionExistingRow[],
): Set<string> {
  const taken = new Set<string>()
  for (const trait of traits) {
    if (trait.definitionId !== 'damage-absorption') continue
    const damageTypeId = trait.damageTypeId
    if (damageTypeId) taken.add(damageTypeId)
  }
  return taken
}

function damageAbsorptionPresetDamageType(presetId: string): string | undefined {
  const registration = getPresetFamily('creature-trait', 'damage-absorption', 'damage-absorption')
  if (!registration) return undefined
  const preset = registration.presets.find((row) => row.id === presetId)
  if (!preset) return undefined
  const damageTypeId = preset.publishConfig.damageTypeId
  return typeof damageTypeId === 'string' ? damageTypeId : undefined
}

function templateAcquisitionDescription(templateId: string, fallback: string): string {
  const vocabulary = getCreatureTraitVocabularyEntry(templateId as CreatureTraitVocabularyId)
  return vocabulary?.description ?? fallback
}

function senseTemplateParts(
  templateId: string,
  senseVocabulary: LabelDescriptionActiveVocabulary | undefined,
  senseVocabularyStatus: 'pending' | 'error' | 'ready',
): Pick<AcquisitionOption, 'description' | 'availability'> {
  const senseId = creatureTraitTemplateSenseId(templateId)
  if (!senseId) {
    const template = getCreatureTraitTemplate(templateId)
    return {
      description: { status: 'ready', text: template?.description ?? '' },
      availability: { status: 'available' },
    }
  }

  if (senseVocabularyStatus !== 'ready') {
    return {
      description: { status: 'ready', text: '' },
      availability: resolveAcquisitionAvailability({
        readiness: { message: SPECIES_SENSE_VOCABULARY_READINESS_MESSAGE },
      }),
    }
  }

  if (!senseVocabulary || !(senseId in senseVocabulary.descriptionById)) {
    return {
      description: { status: 'ready', text: '' },
      availability: resolveAcquisitionAvailability({
        readiness: { message: SPECIES_SENSE_VOCABULARY_READINESS_MESSAGE },
      }),
    }
  }

  const vocabularyDescription = senseVocabulary.descriptionById[senseId] ?? ''
  if (vocabularyDescription.trim().length === 0) {
    return {
      description: { status: 'unresolved', message: SPECIES_SENSE_MISSING_DESCRIPTION_MESSAGE },
      availability: { status: 'available' },
    }
  }

  return {
    description: { status: 'ready', text: vocabularyDescription },
    availability: { status: 'available' },
  }
}

function templateOccurrenceMessage(
  templateId: string,
  traits: readonly CreatureTraitAcquisitionExistingRow[],
  isSense: boolean,
): string | undefined {
  if (isSense) {
    return existingTraitIndexForSenseTemplate(traits, templateId) >= 0
      ? DUPLICATE_SPECIES_SENSE_TRAIT_MESSAGE
      : undefined
  }
  if (!templateOccurrenceTaken(traits, templateId)) return undefined
  const template = getCreatureTraitTemplate(templateId)
  return creatureTraitTemplateOccurrenceMessage(template?.label ?? templateId)
}

function buildTemplateFamilyMenuOption(input: {
  familyId: string
  groupId: string
  traits: readonly CreatureTraitAcquisitionExistingRow[]
  sharedTemplateAvailability: AcquisitionOption['availability']
}): AcquisitionMenuOption | undefined {
  const family = getPresetFamilyOffer('creature-trait', input.familyId, input.familyId)
  if (!family) return undefined
  const zeroPreset = buildPresetFamilyZeroPresetLeaf({
    family,
    groupId: input.groupId,
    availability: input.sharedTemplateAvailability,
  })
  if (zeroPreset) return zeroPreset
  return buildPresetFamilyNestedOption({
    family,
    groupId: input.groupId,
    availability: input.sharedTemplateAvailability,
    resolveChildAvailability: () => input.sharedTemplateAvailability,
  })
}

function buildSenseNavigationGroup(input: {
  rulesetId: string
  traits: readonly CreatureTraitAcquisitionExistingRow[]
  senseVocabulary?: LabelDescriptionActiveVocabulary
  senseVocabularyStatus: 'pending' | 'error' | 'ready'
}): AcquisitionMenuOption | undefined {
  const eligibleMemberIds = SENSES_ACQUISITION_NAVIGATION_GROUP.members.filter((templateId) =>
    listCreatureTraitTemplatesForRuleset(input.rulesetId, 'species').includes(templateId),
  )
  if (eligibleMemberIds.length === 0) return undefined

  const children: AcquisitionOption[] = []
  for (const templateId of eligibleMemberIds) {
    const template = getCreatureTraitTemplate(templateId)
    if (!template) continue
    const base = senseTemplateParts(templateId, input.senseVocabulary, input.senseVocabularyStatus)
    const occurrenceMessage = templateOccurrenceMessage(templateId, input.traits, true)
    const readiness =
      base.availability.status === 'unavailable' && base.availability.code === 'readiness'
        ? { message: base.availability.message }
        : undefined
    const availability = resolveAcquisitionAvailability({
      occurrence: occurrenceMessage ? { message: occurrenceMessage } : undefined,
      readiness,
    })
    children.push({
      id: `template:${templateId}`,
      label: template.label,
      groupId: SENSES_GROUP_ID,
      description: base.description,
      availability,
    })
  }

  if (children.length === 0) return undefined

  return {
    kind: 'navigationGroup',
    navigationGroupId: SENSES_ACQUISITION_NAVIGATION_GROUP.id,
    label: SENSES_ACQUISITION_NAVIGATION_GROUP.label,
    groupId: SENSES_GROUP_ID,
    availability: rollupPresetFamilyParentAvailability(children),
    children,
  }
}

function projectSpeciesTemplates(
  input: ProjectCreatureTraitAcquisitionInput,
): AcquisitionMenuOption[] {
  const templateIds = listCreatureTraitTemplatesForRuleset(input.rulesetId, 'species')
  const senseMemberIds = new Set<string>(SENSES_ACQUISITION_NAVIGATION_GROUP.members)
  const items: AcquisitionMenuOption[] = []

  for (const templateId of templateIds) {
    if (senseMemberIds.has(templateId)) continue
    const template = getCreatureTraitTemplate(templateId)
    if (!template) continue

    const occurrenceMessage = templateOccurrenceMessage(templateId, input.traits, false)
    const availability = resolveAcquisitionAvailability({
      occurrence: occurrenceMessage ? { message: occurrenceMessage } : undefined,
    })

    if (getPresetFamily('creature-trait', templateId, templateId)) {
      const familyOption = buildTemplateFamilyMenuOption({
        familyId: templateId,
        groupId: TEMPLATES_GROUP_ID,
        traits: input.traits,
        sharedTemplateAvailability: availability,
      })
      if (familyOption) items.push(familyOption)
      continue
    }

    items.push({
      id: `template:${templateId}`,
      label: template.label,
      groupId: TEMPLATES_GROUP_ID,
      description: {
        status: 'ready',
        text: templateAcquisitionDescription(templateId, template.description),
      },
      availability,
    })
  }

  return items
}

function projectMonsterTemplates(
  input: ProjectCreatureTraitAcquisitionInput,
): AcquisitionMenuOption[] {
  const templateIds = listCreatureTraitTemplatesForRuleset(input.rulesetId, input.host)
  return templateIds.flatMap((templateId): AcquisitionMenuOption[] => {
    const template = getCreatureTraitTemplate(templateId)
    if (!template) return []
    const occurrenceMessage = templateOccurrenceTaken(input.traits, templateId)
      ? creatureTraitTemplateOccurrenceMessage(template.label)
      : undefined
    const availability = resolveAcquisitionAvailability({
      occurrence: occurrenceMessage ? { message: occurrenceMessage } : undefined,
    })

    if (getPresetFamily('creature-trait', templateId, templateId)) {
      const familyOption = buildTemplateFamilyMenuOption({
        familyId: templateId,
        groupId: TEMPLATES_GROUP_ID,
        traits: input.traits,
        sharedTemplateAvailability: availability,
      })
      return familyOption ? [familyOption] : []
    }

    return [
      {
        id: `template:${templateId}`,
        label: template.label,
        groupId: TEMPLATES_GROUP_ID,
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

function monsterPresetFamilyChildAvailability(
  definitionId: string,
  presetId: string | 'generic',
  traits: readonly CreatureTraitAcquisitionExistingRow[],
  fallbackLabel: string,
): AcquisitionOption['availability'] {
  if (definitionId === 'damage-absorption') {
    if (presetId === 'generic') return { status: 'available' }
    const takenTypes = damageTypeIdsOnMonster(traits)
    const presetDamageType = damageAbsorptionPresetDamageType(presetId)
    if (presetDamageType && takenTypes.has(presetDamageType)) {
      const label =
        getPresetFamily('creature-trait', 'damage-absorption', 'damage-absorption')?.presets.find(
          (row) => row.id === presetId,
        )?.label ?? fallbackLabel
      return resolveAcquisitionAvailability({
        occurrence: { message: creatureTraitTemplateOccurrenceMessage(label) },
      })
    }
    return { status: 'available' }
  }

  if (monsterDefinitionOccurrenceTaken(traits, definitionId)) {
    return resolveAcquisitionAvailability({
      occurrence: { message: creatureTraitTemplateOccurrenceMessage(fallbackLabel) },
    })
  }
  return { status: 'available' }
}

function projectMonsterPresets(
  input: ProjectCreatureTraitAcquisitionInput,
): AcquisitionMenuOption[] {
  const definitions = listRegisteredDefinitions({
    namespace: 'creature-trait',
    host: 'monster',
  }).filter((definition) => definition.acquisitionTarget.definition === 'monster-trait')

  return definitions
    .map((definition): AcquisitionMenuOption => {
      const definitionId = definition.definitionId
      const entry = getCreatureTraitVocabularyEntry(definitionId)
      const vocabularyLabel = entry?.label ?? definition.label
      const groupId = entry?.group ?? 'combat'

      const family = getPresetFamilyOffer('creature-trait', definitionId, definitionId)
      const registration = getPresetFamily('creature-trait', definitionId, definitionId)

      if (family && registration) {
        if (registration.presets.length === 0) {
          const leaf = buildPresetFamilyZeroPresetLeaf({
            family,
            groupId,
            availability: monsterPresetFamilyChildAvailability(
              definitionId,
              'generic',
              input.traits,
              vocabularyLabel,
            ),
          })
          if (leaf) return leaf
        }

        const nested = buildPresetFamilyNestedOption({
          family,
          groupId,
          resolveChildAvailability: (presetId) =>
            monsterPresetFamilyChildAvailability(
              definitionId,
              presetId,
              input.traits,
              vocabularyLabel,
            ),
        })
        if (nested) return nested
      }

      const occurrenceMessage = monsterDefinitionOccurrenceTaken(input.traits, definitionId)
        ? creatureTraitTemplateOccurrenceMessage(vocabularyLabel)
        : undefined
      return {
        id: `preset:${definitionId}`,
        label: vocabularyLabel,
        groupId,
        description: {
          status: 'ready' as const,
          text: entry?.description ?? '',
        },
        search: { includeSupporting: false as const },
        searchTerms: getCreatureTraitSearchTerms(definitionId),
        availability: resolveAcquisitionAvailability({
          occurrence: occurrenceMessage ? { message: occurrenceMessage } : undefined,
        }),
      }
    })
    .sort((left, right) => rowLabel(left).localeCompare(rowLabel(right)))
}

function rowLabel(option: AcquisitionMenuOption): string {
  if ('kind' in option && option.kind === 'family') return option.label
  if ('kind' in option && option.kind === 'navigationGroup') return option.label
  return option.label
}

type CreatureTraitKindByHost = {
  species: ContentTrait['kind']
  monster: Extract<MonsterTrait, { kind: string }>['kind']
}

type TraitAcquisitionDisposition =
  | { kind: 'direct' }
  | { kind: 'definition' }
  | { kind: 'hidden'; reason: string }

const TRAIT_ACQUISITION_BY_HOST = {
  species: {
    custom: { kind: 'direct' },
    save: { kind: 'direct' },
    template: { kind: 'definition' },
    grant: { kind: 'hidden', reason: 'Compact grants are edited through the authored trait.' },
  },
  monster: {
    custom: { kind: 'direct' },
    save: { kind: 'direct' },
    template: { kind: 'definition' },
  },
} as const satisfies {
  [Host in CreatureTraitAcquisitionHost]: Record<
    CreatureTraitKindByHost[Host],
    TraitAcquisitionDisposition
  >
}

function customAndSaveItems(host: CreatureTraitAcquisitionHost): AcquisitionMenuOption[] {
  const groupId = host === 'species' ? CUSTOM_GROUP_ID : GENERAL_GROUP_ID
  const rows = {
    custom: {
      id: CREATURE_TRAIT_CUSTOM_ITEM_ID,
      label: 'Custom trait',
      groupId,
      description: { status: 'ready', text: CREATURE_TRAIT_CUSTOM_DESCRIPTION },
      availability: { status: 'available' },
    },
    save: {
      id: CREATURE_TRAIT_SAVE_ITEM_ID,
      label: 'Saving throw',
      groupId,
      description: {
        status: 'ready',
        text: 'Structured saving throw with damage, conditions, and repeat saves.',
      },
      availability: { status: 'available' },
    },
  } satisfies Record<string, AcquisitionOption>
  const policy = TRAIT_ACQUISITION_BY_HOST[host]
  return (['custom', 'save'] as const)
    .filter((kind) => policy[kind].kind === 'direct')
    .map((kind) => rows[kind])
}

export const MONSTER_TRAIT_ACQUISITION_GROUPS: CreatureTraitAcquisitionProjection['groups'] = [
  MONSTER_TRAIT_TEMPLATE_GROUP,
  ...CREATURE_TRAIT_GROUPS.map((id) => ({
    id,
    label: getCreatureTraitGroupEntry(id)?.label ?? id,
  })),
]

export function projectCreatureTraitAcquisition(
  input: ProjectCreatureTraitAcquisitionInput,
): CreatureTraitAcquisitionProjection {
  if (input.host === 'species') {
    const senseVocabularyStatus = input.senseVocabularyStatus ?? 'pending'
    const templates = projectSpeciesTemplates(input)
    const sensesGroup = buildSenseNavigationGroup({
      rulesetId: input.rulesetId,
      traits: input.traits,
      senseVocabulary: input.senseVocabulary,
      senseVocabularyStatus,
    })
    const items: AcquisitionMenuOption[] = [
      ...templates,
      ...(sensesGroup ? [sensesGroup] : []),
      ...customAndSaveItems('species'),
    ]
    return { items, groups: SPECIES_TRAIT_ACQUISITION_GROUPS }
  }

  const items: AcquisitionMenuOption[] = [
    ...projectMonsterTemplates(input),
    ...projectMonsterPresets(input),
    ...customAndSaveItems('monster'),
  ]
  return { items, groups: MONSTER_TRAIT_ACQUISITION_GROUPS }
}
