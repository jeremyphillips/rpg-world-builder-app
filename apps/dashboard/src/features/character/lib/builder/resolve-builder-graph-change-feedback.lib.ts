import { characterBuilderGraphChangeMessages, formatFieldMessage } from '@rpg/contracts'

import type { BuilderSessionGraphChangeFeedback } from '../../session/builder-session.types'

export function resolveBuilderGraphChangeFeedbackAlert(
  feedback: BuilderSessionGraphChangeFeedback,
) {
  switch (feedback.kind) {
    case 'reconciliation_failed':
      return {
        title: formatFieldMessage(characterBuilderGraphChangeMessages.reconciliationFailedTitle()),
        description: formatFieldMessage(
          characterBuilderGraphChangeMessages.reconciliationFailedDescription(),
        ),
      }
    case 'resolution_unavailable':
      return {
        title: formatFieldMessage(characterBuilderGraphChangeMessages.resolutionUnavailableTitle()),
        description: formatFieldMessage(
          characterBuilderGraphChangeMessages.resolutionUnavailableDescription(),
        ),
      }
  }
}
