import { characterBuilderStepSelectionMessages, formatFieldMessage } from '@rpg/contracts'

export type CatalogInvalidChildRepairCopyInput =
  | {
      variant: 'verified_unavailable'
      kind: string
      hasAlternatives: boolean
    }
  | {
      variant: 'verification_failed'
      kind: string
    }
  | {
      variant: 'group_unavailable'
      group: string
      hasAlternatives: boolean
    }
  | {
      variant: 'group_verification_failed'
      group: string
    }

export function formatCatalogInvalidChildRepairCopy(input: CatalogInvalidChildRepairCopyInput): {
  title: string
  description: string
} {
  if (input.variant === 'verified_unavailable') {
    return {
      title: formatFieldMessage(
        characterBuilderStepSelectionMessages.childSelectedUnavailable({ kind: input.kind }),
      ),
      description: formatFieldMessage(
        input.hasAlternatives
          ? characterBuilderStepSelectionMessages.childRemoveOrChooseAnother()
          : characterBuilderStepSelectionMessages.childRemoveToContinue(),
      ),
    }
  }

  if (input.variant === 'verification_failed') {
    return {
      title: formatFieldMessage(
        characterBuilderStepSelectionMessages.childVerifyFailed({ kind: input.kind }),
      ),
      description: formatFieldMessage(
        characterBuilderStepSelectionMessages.childRemoveToContinue(),
      ),
    }
  }

  if (input.variant === 'group_unavailable') {
    return {
      title: formatFieldMessage(
        characterBuilderStepSelectionMessages.choiceForGroupUnavailable({ group: input.group }),
      ),
      description: formatFieldMessage(
        input.hasAlternatives
          ? characterBuilderStepSelectionMessages.childRemoveOrChooseAnother()
          : characterBuilderStepSelectionMessages.childRemoveToContinue(),
      ),
    }
  }

  return {
    title: formatFieldMessage(
      characterBuilderStepSelectionMessages.choiceForGroupVerifyFailed({ group: input.group }),
    ),
    description: formatFieldMessage(characterBuilderStepSelectionMessages.childRemoveToContinue()),
  }
}
