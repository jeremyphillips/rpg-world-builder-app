import type { CharacterClass } from '../../../content/classes/class'
import { resolveEquipmentContentId } from '../../../content/classes/character-creation/starting-equipment'
import type { Equipment } from '../../../content/equipment'
import {
  appendEquipmentEntry,
  inventoryBucketForEquipment,
  type CharacterEquipment,
  type CharacterEquipmentEntry,
} from '../../character/sheet/equipment-inventory'
import type { CharacterSelectionSource } from '../../character/sheet/selection-sources'
import type { ChoiceSet } from '../choice-set'
import type { CharacterBuildCatalogIndex } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import { choiceSetContextForActiveOccurrence } from '../resolvers/grants/active-grant-choice-sets'
import { collectActiveCharacterGrants } from '../resolvers/grants/collect-active-character-grants'
import { buildChoiceSetId } from '../choice-set'

// ---------------------------------------------------------------------------
// Content-grant equipment — fixed and choice equipment from the active cohort,
// composed into inventory without writing the draft grant channel.
// ---------------------------------------------------------------------------

function mergeEntrySources(
  existing: CharacterEquipmentEntry | undefined,
  sources: CharacterSelectionSource[],
): CharacterSelectionSource[] {
  const merged = [...(existing?.sources ?? [])]
  for (const source of sources) {
    const duplicate = merged.some(
      (entry) =>
        entry.kind === source.kind &&
        entry.sourceId === source.sourceId &&
        entry.grantId === source.grantId &&
        entry.grantRowId === source.grantRowId,
    )
    if (!duplicate) merged.push(source)
  }
  return merged
}

function appendEquipmentRow(
  inventory: CharacterEquipment,
  equipment: Equipment,
  quantity: number,
  sources: CharacterSelectionSource[],
): CharacterEquipment {
  const bucket = inventoryBucketForEquipment(equipment)
  const existingIndex = inventory[bucket].findIndex((entry) => entry.equipmentId === equipment.id)
  const existing = existingIndex >= 0 ? inventory[bucket][existingIndex] : undefined
  const entry: CharacterEquipmentEntry = {
    equipmentId: equipment.id,
    quantity: (existing?.quantity ?? 0) + quantity,
    sources: mergeEntrySources(existing, sources),
    ...(existing?.equipped !== undefined ? { equipped: existing.equipped } : {}),
    ...(existing?.modifiers ? { modifiers: existing.modifiers } : {}),
  }

  if (existingIndex >= 0) {
    const nextBucket = [...inventory[bucket]]
    nextBucket[existingIndex] = entry
    return { ...inventory, [bucket]: nextBucket }
  }

  return appendEquipmentEntry(inventory, equipment, entry)
}

function rulesetIdFromDraft(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  characterClass?: CharacterClass,
): string | undefined {
  return (
    characterClass?.rulesetId ??
    (draft.species.speciesId
      ? catalogIndex.species.get(draft.species.speciesId)?.rulesetId
      : undefined) ??
    (draft.class.classId ? catalogIndex.classes.get(draft.class.classId)?.rulesetId : undefined)
  )
}

function resolveEquipmentId(
  slugOrId: string,
  rulesetId: string,
  catalogIndex: CharacterBuildCatalogIndex,
): Equipment | undefined {
  const contentId = slugOrId.includes(':')
    ? slugOrId
    : resolveEquipmentContentId(rulesetId, slugOrId)
  return catalogIndex.equipment.get(contentId)
}

/** Applies cohort equipment grants directly to inventory (not draft.equipment.grants). */
export function appendGrantEquipmentFromActiveCohort(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  inventory: CharacterEquipment,
  options?: {
    characterClass?: CharacterClass
    choiceSets?: readonly ChoiceSet[]
  },
): CharacterEquipment {
  const characterClass =
    options?.characterClass ??
    (draft.class.classId ? catalogIndex.classes.get(draft.class.classId) : undefined)
  const cohort = collectActiveCharacterGrants({ draft, catalogIndex, characterClass })
  const choiceSets = options?.choiceSets ?? []
  const choiceSetById = new Map(choiceSets.map((choiceSet) => [choiceSet.id, choiceSet]))
  const rulesetId = rulesetIdFromDraft(draft, catalogIndex, characterClass)
  if (!rulesetId) return inventory

  let result = inventory

  for (const occurrence of cohort) {
    if (occurrence.grant.kind !== 'equipment') continue
    const inner = occurrence.grant.grant
    const sources = occurrence.sources

    if (inner.kind === 'grant') {
      const equipment = resolveEquipmentId(inner.equipmentSlug, rulesetId, catalogIndex)
      if (!equipment) continue
      result = appendEquipmentRow(result, equipment, inner.quantity ?? 1, sources)
      continue
    }

    if (inner.kind !== 'choice') continue

    const ctx = choiceSetContextForActiveOccurrence(occurrence, catalogIndex)
    const choiceSetId = buildChoiceSetId(ctx.sourceType, ctx.sourceId, ctx.slot)
    const choiceSet = choiceSetById.get(choiceSetId)
    if (!choiceSet) continue

    for (const equipmentId of draft.choiceSelections[choiceSetId] ?? []) {
      const equipment = catalogIndex.equipment.get(equipmentId)
      if (!equipment) continue
      result = appendEquipmentRow(result, equipment, 1, sources)
    }
  }

  return result
}
