import type {
  CharacterBuildCatalogIndex,
  ResolvedCharacterCreationRules,
} from '../../character-builder/context'
import { resolveEquippedArmorFromInventory } from '../sheet/equipment-inventory'
import type { Character } from '../sheet/sheet'
import { getCharacterTotalLevel } from '../sheet/sheet'
import type { CharacterDerivationInput } from './profile'

/**
 * Adapts a persisted character sheet into the global character derivation input shape.
 *
 * Exception: imports `CharacterBuildCatalogIndex` from character-builder for shared
 * indexed-catalog lookup — not draft or ChoiceSet semantics.
 */
export function toCharacterSheetDerivationInput(
  character: Character,
  catalogIndex: CharacterBuildCatalogIndex,
  rules: ResolvedCharacterCreationRules,
): CharacterDerivationInput {
  const primaryClassId = character.classes[0]?.classId
  const characterClass = primaryClassId ? catalogIndex.classes.get(primaryClassId) : undefined
  const equippedArmor = resolveEquippedArmorFromInventory({
    equipment: character.equipment,
    catalog: catalogIndex.equipment,
  })

  return {
    level: getCharacterTotalLevel(character),
    armorClassRules: rules.armorClass,
    abilityScores: character.abilityScores,
    characterClass,
    proficiencies: character.proficiencies,
    skillProficiencies: Array.from(catalogIndex.skillProficiencies.values()),
    equippedArmor: equippedArmor.pieces.length > 0 ? equippedArmor.pieces : undefined,
    unresolvedEquippedArmor: equippedArmor.unresolvedEntryIds.length > 0,
  }
}
