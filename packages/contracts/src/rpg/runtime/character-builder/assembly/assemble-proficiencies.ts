import type { CharacterClass } from '../../../content/classes/class'
import type { CharacterProficiencies } from '../../character/sheet/proficiencies'
import type { ChoiceSet } from '../choice-set'
import { assembleLanguageProficiencyEntries } from './assemble-language-proficiencies'
import { assembleArmorProficiencyEntries } from './assemble-armor-proficiencies'
import {
  assembleSkillProficiencyEntries,
  mergeSkillProficiencyEntries,
} from './assemble-skill-proficiencies'
import { assembleToolProficiencyEntries } from './assemble-tool-proficiencies'
import { assembleWeaponProficiencyEntries } from './assemble-weapon-proficiencies'
import { assembleFeatSkilledProficiencyEntries } from './assemble-feat-skilled-proficiencies'
import { mergeToolProficiencyEntries } from './assemble-tool-proficiencies'
import type { CharacterBuildCatalogIndex, CharacterBuildContext } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'

// ---------------------------------------------------------------------------
// Proficiency aggregate assembly — composes per-domain orchestration modules.
// ---------------------------------------------------------------------------

/**
 * Merges class-fixed, grant-derived, and ChoiceSet-selected proficiency rows
 * across all domains for preview and finalize.
 */
export function assembleCharacterProficiencies(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  choiceSets: readonly ChoiceSet[],
  characterClass: CharacterClass | undefined,
  context: CharacterBuildContext,
): CharacterProficiencies {
  const skilledEntries = assembleFeatSkilledProficiencyEntries(draft, catalogIndex, choiceSets)

  const languages = assembleLanguageProficiencyEntries(
    draft,
    context,
    catalogIndex.languages,
    choiceSets,
    characterClass,
    context,
    catalogIndex,
  )

  return {
    skills: mergeSkillProficiencyEntries([
      ...skilledEntries.skills,
      ...assembleSkillProficiencyEntries(draft, catalogIndex, choiceSets, characterClass),
    ]),
    weapons: assembleWeaponProficiencyEntries(
      draft,
      catalogIndex,
      choiceSets,
      characterClass,
      context,
    ),
    armor: assembleArmorProficiencyEntries(
      draft,
      catalogIndex,
      choiceSets,
      characterClass,
      context,
    ),
    tools: mergeToolProficiencyEntries([
      ...skilledEntries.tools,
      ...assembleToolProficiencyEntries(draft, catalogIndex, choiceSets, characterClass),
    ]),
    languages,
  }
}
