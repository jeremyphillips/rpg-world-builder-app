export const MONSTER_REFERENCE_ACTION_LABEL = 'Source action'
export const MONSTER_REFERENCE_ACTION_HINT =
  'Choose an attack or ability from Actions. If you select several attacks, the creature makes one of them.'

export const MONSTER_REMOVE_REFERENCED_ACTION_HEADLINE = 'Remove referenced action'
export const MONSTER_MOVE_REFERENCED_ACTION_HEADLINE = 'Move referenced action'

export function formatRemoveReferencedActionBody(names: string): string {
  return `This action is used by ${names}. Removing it drops that reference.`
}

export function formatMoveReferencedActionBody(names: string): string {
  return `${names} will be invalid until this action is moved back to Actions.`
}

export const MONSTER_ACTION_REFERENCE_ACQUISITION_LABEL = 'Use existing action'
export const MONSTER_ACTION_REFERENCE_UNNAMED_TITLE = 'Use action'
export const MONSTER_ACTION_REFERENCE_CHOOSE_SOURCE = 'Choose a source action'
export const MONSTER_ACTION_REFERENCE_SOURCE_UNAVAILABLE = 'Source action unavailable'

export function formatMonsterActionReferenceUseTitle(names: string): string {
  return `Use ${names}`
}

export function formatMonsterActionReferenceUsesSummary(names: string): string {
  return `Uses ${names}`
}

export const MONSTER_REACTION_REFERENCE_HINT =
  'The reaction uses this action. The action stays in Actions.'
export const MONSTER_REACTION_ADDITIONAL_RULES_LABEL = 'Additional rules'
export const MONSTER_REACTION_ADDITIONAL_RULES_HINT =
  'Additional restrictions or effects when using the referenced action.'
