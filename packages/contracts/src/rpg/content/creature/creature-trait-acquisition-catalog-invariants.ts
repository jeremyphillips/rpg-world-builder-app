import { CREATURE_TRAIT_TEMPLATE_IDS, type CreatureTraitTemplateId } from './traits/templates'
import { SENSES_ACQUISITION_NAVIGATION_GROUP } from './traits/senses-navigation-group'
import {
  CREATURE_TRAIT_VOCABULARY_IDS,
  type CreatureTraitVocabularyId,
} from '../../vocab/creature/trait-vocabulary'
import type { AcquisitionDraftTarget } from '../preset-family/acquisition-selection'
import { listRegisteredDefinitions } from '../preset-family/mechanical-definition-registry'

const TEMPLATE_VOCABULARY_IDS = new Set<string>(CREATURE_TRAIT_TEMPLATE_IDS)

const CREATURE_TRAIT_ACQUISITION_NAVIGATION_GROUP_IDS = [
  SENSES_ACQUISITION_NAVIGATION_GROUP.id,
] as const

function formatAcquisitionTarget(target: AcquisitionDraftTarget): string {
  switch (target.definition) {
    case 'trait-template':
      return `trait-template:${target.templateId}`
    case 'monster-trait':
      return `monster-trait:${target.definitionId}`
    case 'content-trait':
      return `content-trait:${target.kind}`
    case 'monster-action':
      return `monster-action:${target.kind}`
    default: {
      const unreachable: never = target
      return String(unreachable)
    }
  }
}

function assertVocabularyAcquisitionTargets(): void {
  const definitionsById = new Map(
    listRegisteredDefinitions({ namespace: 'creature-trait' }).map((definition) => [
      definition.definitionId,
      definition,
    ]),
  )

  for (const vocabularyId of CREATURE_TRAIT_VOCABULARY_IDS) {
    const definition = definitionsById.get(vocabularyId)
    if (!definition) {
      throw new Error(
        `Creature trait vocabulary id "${vocabularyId}" has no registered mechanical definition.`,
      )
    }

    const { acquisitionTarget } = definition
    if (TEMPLATE_VOCABULARY_IDS.has(vocabularyId)) {
      if (acquisitionTarget.definition !== 'trait-template') {
        throw new Error(
          `Vocabulary id "${vocabularyId}" must use a trait-template acquisition target, not ${formatAcquisitionTarget(acquisitionTarget)}.`,
        )
      }
      if (acquisitionTarget.templateId !== vocabularyId) {
        throw new Error(
          `Trait-template target for vocabulary id "${vocabularyId}" must use templateId "${vocabularyId}", not "${acquisitionTarget.templateId}".`,
        )
      }
      continue
    }

    if (acquisitionTarget.definition !== 'monster-trait') {
      throw new Error(
        `Vocabulary id "${vocabularyId}" must use a monster-trait acquisition target, not ${formatAcquisitionTarget(acquisitionTarget)}.`,
      )
    }
    if (acquisitionTarget.definitionId !== vocabularyId) {
      throw new Error(
        `Monster-trait target for vocabulary id "${vocabularyId}" must use definitionId "${vocabularyId}", not "${acquisitionTarget.definitionId}".`,
      )
    }
  }
}

function assertTemplateIdsAreNotMonsterTraitDefinitions(): void {
  for (const templateId of CREATURE_TRAIT_TEMPLATE_IDS) {
    const definition = listRegisteredDefinitions({ namespace: 'creature-trait' }).find(
      (row) => row.definitionId === templateId,
    )
    if (!definition) {
      throw new Error(`Template id "${templateId}" is missing a mechanical definition.`)
    }
    if (definition.acquisitionTarget.definition === 'monster-trait') {
      throw new Error(
        `Template id "${templateId}" must not register a monster-trait acquisition target.`,
      )
    }
  }
}

function assertSaveIsNotAVocabularyTarget(): void {
  const save = listRegisteredDefinitions({ namespace: 'creature-trait' }).find(
    (row) => row.definitionId === 'save',
  )
  if (!save) {
    throw new Error('Registered save trait mechanical definition is missing.')
  }
  if (
    save.acquisitionTarget.definition !== 'content-trait' ||
    save.acquisitionTarget.kind !== 'save'
  ) {
    throw new Error(
      `Save trait acquisition target must be content-trait:save, not ${formatAcquisitionTarget(save.acquisitionTarget)}.`,
    )
  }
  if ((CREATURE_TRAIT_VOCABULARY_IDS as readonly string[]).includes('save')) {
    throw new Error('Save must not appear in creature trait vocabulary ids.')
  }
}

function assertSenseTemplatesAreNotVocabularyIds(): void {
  for (const templateId of SENSES_ACQUISITION_NAVIGATION_GROUP.members) {
    if ((CREATURE_TRAIT_VOCABULARY_IDS as readonly string[]).includes(templateId)) {
      throw new Error(
        `Sense template id "${templateId}" must not be a creature trait vocabulary id.`,
      )
    }
  }
}

function assertPresetFamilyShape(): void {
  const familyIdOwners = new Map<string, string>()

  for (const definition of listRegisteredDefinitions({ namespace: 'creature-trait' })) {
    if (definition.flatPresets.size > 0) {
      throw new Error(
        `Creature-trait definition "${definition.definitionId}" must not register flat presets (found ${definition.flatPresets.size}).`,
      )
    }

    if (definition.families.size > 1) {
      throw new Error(
        `Creature-trait definition "${definition.definitionId}" must have at most one preset family (found ${definition.families.size}).`,
      )
    }

    for (const family of definition.families.values()) {
      if (family.id !== definition.definitionId) {
        throw new Error(
          `Preset family id "${family.id}" on definition "${definition.definitionId}" must equal the definition id.`,
        )
      }

      const previousOwner = familyIdOwners.get(family.id)
      if (previousOwner && previousOwner !== definition.definitionId) {
        throw new Error(
          `Preset family id "${family.id}" is registered on multiple definitions: ${previousOwner}, ${definition.definitionId}.`,
        )
      }
      familyIdOwners.set(family.id, definition.definitionId)

      const target = definition.acquisitionTarget
      if (target.definition === 'trait-template' && target.templateId === definition.definitionId) {
        continue
      }
      if (
        target.definition === 'monster-trait' &&
        target.definitionId === definition.definitionId
      ) {
        continue
      }
      throw new Error(
        `Definition "${definition.definitionId}" with family "${family.id}" has mismatched acquisition target ${formatAcquisitionTarget(target)}.`,
      )
    }
  }
}

function assertNavigationGroupIdsDisjointFromFamilyIds(): void {
  const familyIds = new Set<string>()
  for (const definition of listRegisteredDefinitions({ namespace: 'creature-trait' })) {
    for (const familyId of definition.families.keys()) {
      familyIds.add(familyId)
    }
  }

  for (const navigationGroupId of CREATURE_TRAIT_ACQUISITION_NAVIGATION_GROUP_IDS) {
    if (familyIds.has(navigationGroupId)) {
      throw new Error(
        `Navigation group id "${navigationGroupId}" must not match a preset family id.`,
      )
    }
  }
}

function assertNoDuplicateDefinitionAcquisitionTargets(): void {
  const targetByDefinitionId = new Map<string, string>()

  for (const definition of listRegisteredDefinitions({ namespace: 'creature-trait' })) {
    const targetKey = formatAcquisitionTarget(definition.acquisitionTarget)
    const existing = targetByDefinitionId.get(definition.definitionId)
    if (existing && existing !== targetKey) {
      throw new Error(
        `Definition id "${definition.definitionId}" has conflicting acquisition targets: ${existing}, ${targetKey}.`,
      )
    }
    targetByDefinitionId.set(definition.definitionId, targetKey)
  }

  const vocabularyTemplateIds = CREATURE_TRAIT_VOCABULARY_IDS.filter(
    (id): id is CreatureTraitTemplateId => TEMPLATE_VOCABULARY_IDS.has(id),
  )
  for (const templateId of vocabularyTemplateIds) {
    const definition = listRegisteredDefinitions({ namespace: 'creature-trait' }).find(
      (row) => row.definitionId === templateId,
    )
    if (!definition) continue
    const monsterTraitSibling = listRegisteredDefinitions({ namespace: 'creature-trait' }).find(
      (row) =>
        row.definitionId !== templateId &&
        row.acquisitionTarget.definition === 'monster-trait' &&
        row.acquisitionTarget.definitionId === templateId,
    )
    if (monsterTraitSibling) {
      throw new Error(
        `Template vocabulary id "${templateId}" must not also register monster-trait definition "${monsterTraitSibling.definitionId}".`,
      )
    }
  }

  const vocabularyOnlyIds = CREATURE_TRAIT_VOCABULARY_IDS.filter(
    (id): id is CreatureTraitVocabularyId => !TEMPLATE_VOCABULARY_IDS.has(id),
  )
  for (const vocabularyId of vocabularyOnlyIds) {
    const templateSibling = listRegisteredDefinitions({ namespace: 'creature-trait' }).find(
      (row) =>
        row.acquisitionTarget.definition === 'trait-template' &&
        row.acquisitionTarget.templateId === vocabularyId,
    )
    if (templateSibling && templateSibling.definitionId !== vocabularyId) {
      throw new Error(
        `Vocabulary id "${vocabularyId}" must not also resolve as trait-template "${templateSibling.definitionId}".`,
      )
    }
  }
}

/** Throws when the loaded catalog would emit overlapping acquisition targets. */
export function assertCreatureTraitAcquisitionCatalogInvariants(): void {
  assertVocabularyAcquisitionTargets()
  assertTemplateIdsAreNotMonsterTraitDefinitions()
  assertSaveIsNotAVocabularyTarget()
  assertSenseTemplatesAreNotVocabularyIds()
  assertPresetFamilyShape()
  assertNavigationGroupIdsDisjointFromFamilyIds()
  assertNoDuplicateDefinitionAcquisitionTargets()
}
