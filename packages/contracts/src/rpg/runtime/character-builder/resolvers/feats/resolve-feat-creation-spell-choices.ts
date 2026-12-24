import type { Spell } from '../../../../content/spell'
import { buildChoiceSetId } from '../../choice-set'
import type { ChoiceSet } from '../../choice-set'
import type { CharacterBuildCatalogIndex } from '../../context'
import type { z } from 'zod'
import type { magicInitiateSpellListSlugSchema } from '../../../../content/feat/feat-creation'

type MagicInitiateSpellListSlug = z.infer<typeof magicInitiateSpellListSlugSchema>
import {
  choiceSetContextForActiveOccurrence,
  slotForActiveGrantOccurrence,
} from '../grants/active-grant-choice-set-context'
import { collectActiveCharacterGrants } from '../grants/collect-active-character-grants'
import { resolveFeatSelectionChoiceSetId } from '../grants/feat-selection-choice-set-id'
import type { ChoiceSourceResolver } from '../registry/choice-source-resolver'
import { resolveFeatContentId } from './feat-grant-eligibility'
import { isFeatGrantOccurrenceComplete } from './resolve-feat-pick-configuration-complete'

function spellOptionsForClassList(
  catalogIndex: CharacterBuildCatalogIndex,
  classSlug: MagicInitiateSpellListSlug,
  spellLevel: number,
): ChoiceSet['options'] {
  return [...catalogIndex.spells.values()]
    .filter((spell: Spell) => spell.classIds.includes(classSlug) && spell.level === spellLevel)
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((spell) => ({ id: spell.id, label: spell.name }))
}

/** Emits Magic Initiate cantrip and level-1 spell ChoiceSets on the Spells step. */
export const resolveFeatCreationSpellChoices: ChoiceSourceResolver = (
  draft,
  context,
  catalogIndex,
) => {
  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined
  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext: context,
  })

  const choiceSets: ChoiceSet[] = []

  for (const occurrence of cohort) {
    if (
      occurrence.grant.kind !== 'featChoice' &&
      occurrence.grant.kind !== 'exclusiveGrantChoice'
    ) {
      continue
    }
    if (!isFeatGrantOccurrenceComplete(draft, catalogIndex, occurrence)) continue

    const choiceSetId = resolveFeatSelectionChoiceSetId(draft, occurrence, catalogIndex)
    if (!choiceSetId) continue

    const selectedIds = draft.choiceSelections[choiceSetId] ?? []
    const featId = resolveFeatContentId(selectedIds[0]!, catalogIndex)
    if (!featId) continue

    const feat = catalogIndex.featsById.get(featId)
    const configuration = draft.featConfigurations?.[occurrence.key]
    if (feat?.creation?.kind !== 'magicInitiate' || configuration?.kind !== 'magicInitiate') {
      continue
    }

    const listSlug = configuration.list
    const cantripCtx = choiceSetContextForActiveOccurrence(
      occurrence,
      catalogIndex,
      `${slotForActiveGrantOccurrence(occurrence)}:magic-initiate:cantrips`,
    )
    const spellCtx = choiceSetContextForActiveOccurrence(
      occurrence,
      catalogIndex,
      `${slotForActiveGrantOccurrence(occurrence)}:magic-initiate:level-1`,
    )

    choiceSets.push(
      {
        id: buildChoiceSetId(cantripCtx.sourceType, cantripCtx.sourceId, cantripCtx.slot),
        sourceType: cantripCtx.sourceType,
        sourceId: cantripCtx.sourceId,
        choiceType: 'cantrip',
        min: feat.creation.cantripCount,
        max: feat.creation.cantripCount,
        options: spellOptionsForClassList(catalogIndex, listSlug, 0),
        required: false,
        provenance: cantripCtx.provenance,
        label: `${feat.name} cantrips`,
      },
      {
        id: buildChoiceSetId(spellCtx.sourceType, spellCtx.sourceId, spellCtx.slot),
        sourceType: spellCtx.sourceType,
        sourceId: spellCtx.sourceId,
        choiceType: 'spell',
        min: feat.creation.level1SpellCount,
        max: feat.creation.level1SpellCount,
        options: spellOptionsForClassList(catalogIndex, listSlug, 1),
        required: false,
        provenance: spellCtx.provenance,
        label: `${feat.name} level 1 spell`,
      },
    )
  }

  return choiceSets
}
