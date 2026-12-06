import { defineMessage } from '@rpg/contracts'

/** Proficiency grant validation messages (tier 3 form overrides). */
export const proficiencyGrantValidationMessages = {
  explicitPoolSlugsRequired: defineMessage(
    'validation.proficiencyGrant.explicitPoolSlugsRequired',
    () => 'Specific lists require at least one item.',
    () => 'Missing pool items',
  ),
  filteredPoolCategoriesRequired: defineMessage(
    'validation.proficiencyGrant.filteredPoolCategoriesRequired',
    () => 'Filtered pools require at least one category or specific tool.',
    () => 'Missing pool categories',
  ),
  explicitSkillPoolRequired: defineMessage(
    'validation.proficiencyGrant.explicitSkillPoolRequired',
    () => 'Selected skill lists require at least one skill.',
    () => 'Missing skills',
  ),
}
