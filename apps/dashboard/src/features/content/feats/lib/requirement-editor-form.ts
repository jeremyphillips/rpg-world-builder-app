import { formatRequirementExpression, MAX_CHARACTER_LEVEL } from '@rpg/contracts'

import { REQUIREMENT_LEAF_TYPE_LABELS } from './requirement-editor-constants'
import {
  type PrerequisiteEditorValue,
  type RequirementGroupForm,
  type RequirementLeafType,
} from './requirement-editor-form-schema'
import {
  isRequirementLeafForm,
  requirementEditorToPreviewExpression,
  requirementGroupToPreviewExpression,
} from './requirement-editor-form-values'

export {
  createPrerequisiteEditorSchema,
  refineRequirementEditor,
} from './requirement-editor-form-refine'
export { requirementEditorValidationMessages } from './requirement-editor-form-messages'

/** CollapsibleListItem title for one condition set — typed leaves only, first-seen order. */
export function formatRequirementConditionSetTitle(
  group: RequirementGroupForm,
  setIndex: number,
): string {
  const seenTypes = new Set<RequirementLeafType>()
  const orderedTypes: RequirementLeafType[] = []

  for (const leaf of group.requirements) {
    if (!isRequirementLeafForm(leaf)) continue
    if (seenTypes.has(leaf.type)) continue
    seenTypes.add(leaf.type)
    orderedTypes.push(leaf.type)
  }

  if (orderedTypes.length === 0) {
    return `Condition set ${setIndex + 1}`
  }

  const typeLabels = orderedTypes.map((type) => REQUIREMENT_LEAF_TYPE_LABELS[type])
  return `${typeLabels.join(' and ')} condition`
}

/** Player-facing summary for one condition set — omitted when nothing is previewable yet. */
export function formatRequirementConditionSetSummary(
  group: RequirementGroupForm,
  maxLevel: number = MAX_CHARACTER_LEVEL,
): string | undefined {
  const expression = requirementGroupToPreviewExpression(group, maxLevel)
  if (!expression) return undefined
  return formatRequirementExpression(expression)
}

/** Player-facing preview for the requirement editor. */
export function formatRequirementEditorPreview(
  value: PrerequisiteEditorValue | undefined,
  maxLevel: number = MAX_CHARACTER_LEVEL,
): string {
  const expression = requirementEditorToPreviewExpression(value, maxLevel)
  if (!expression) {
    return 'No prerequisites'
  }
  return formatRequirementExpression(expression)
}
