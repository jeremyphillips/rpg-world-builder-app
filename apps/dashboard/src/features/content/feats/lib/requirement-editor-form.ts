import { formatRequirementExpression, MAX_CHARACTER_LEVEL } from '@rpg/contracts'

import { type PrerequisiteEditorValue } from './requirement-editor-form-schema'
import { requirementEditorToPreviewExpression } from './requirement-editor-form-values'

export {
  createPrerequisiteEditorSchema,
  refineRequirementEditor,
} from './requirement-editor-form-refine'
export { requirementEditorValidationMessages } from './requirement-editor-form-messages'

/** Player-facing preview for the requirement editor. */
export function formatRequirementEditorPreview(
  value: PrerequisiteEditorValue | undefined,
  maxLevel: number = MAX_CHARACTER_LEVEL,
): string {
  const expression = requirementEditorToPreviewExpression(value, maxLevel)
  if (!expression) {
    return 'No prerequisites'
  }
  return `Requires ${formatRequirementExpression(expression)}`
}
