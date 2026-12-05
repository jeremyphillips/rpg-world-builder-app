import {
  characterBuilderValidationMessages,
  formatFieldMessage,
  getCharacterBuilderChromeMessages,
  resolveCharacterBuilderChromeVariant,
  type CharacterBuildContext,
} from '@rpg/contracts'

import {
  BUILDER_SESSION_VALIDATION_ALERT_HEADINGS,
  type BuilderSessionValidationAlertHeading,
} from '../../session/builder-session.types'

export function resolveBuilderValidationAlertHeading(
  context: CharacterBuildContext,
  alertHeading: BuilderSessionValidationAlertHeading,
): string {
  if (alertHeading === BUILDER_SESSION_VALIDATION_ALERT_HEADINGS.createFailure) {
    const variant = resolveCharacterBuilderChromeVariant(context)
    return getCharacterBuilderChromeMessages(variant).createValidationFailureHeading
  }

  return formatFieldMessage(characterBuilderValidationMessages.completeRequiredFields())
}
