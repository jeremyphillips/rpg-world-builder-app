import type { BuilderStep } from '@rpg/contracts'
import type { CharacterBuilderStepId } from '@rpg/contracts/rpg/character-builder'
import { Button, Text } from '@rpg/ui'
import { FormActionsBar } from '@rpg/ui/form'

import {
  getAdjacentBuilderStepId,
  isFirstBuilderStep,
  isReviewBuilderStep,
} from '../../../../lib/builder/character-builder-navigation'

export type CharacterBuilderFooterProps = {
  currentStepId: CharacterBuilderStepId
  steps?: readonly BuilderStep[]
  canCreateCharacter?: boolean
  createLabel: string
  creatingLabel: string
  reviewFooterHint: string
  continueLabel?: string
  continueDisabled?: boolean
  secondaryAction?: {
    label: string
    onClick: () => void
  }
  onBack: () => void
  onContinue: () => void
  onCreateCharacter: () => void
  isCreating?: boolean
}

export function CharacterBuilderFooter({
  currentStepId,
  steps,
  canCreateCharacter = true,
  createLabel,
  creatingLabel,
  reviewFooterHint,
  onBack,
  continueLabel = 'Continue',
  continueDisabled = false,
  secondaryAction,
  onContinue,
  onCreateCharacter,
  isCreating = false,
}: CharacterBuilderFooterProps) {
  const showBack = !isFirstBuilderStep(currentStepId, steps)
  const onReview = isReviewBuilderStep(currentStepId)
  const canContinue = getAdjacentBuilderStepId(currentStepId, 'forward', steps) !== null
  const createDisabled = isCreating || !canCreateCharacter

  return (
    <FormActionsBar
      placement="docked"
      validationSummary={
        onReview && !canCreateCharacter ? (
          <Text variant="supporting" className="mb-3">
            {reviewFooterHint}
          </Text>
        ) : undefined
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        {showBack ? (
          <Button type="button" variant="outline" onClick={onBack}>
            Back
          </Button>
        ) : null}

        {onReview ? (
          <Button
            variant="primary"
            type="button"
            disabled={createDisabled}
            onClick={onCreateCharacter}
          >
            {isCreating ? creatingLabel : createLabel}
          </Button>
        ) : secondaryAction ? (
          <Button type="button" variant="outline" onClick={secondaryAction.onClick}>
            {secondaryAction.label}
          </Button>
        ) : null}

        {onReview ? null : canContinue ? (
          <Button variant="primary" type="button" disabled={continueDisabled} onClick={onContinue}>
            {continueLabel}
          </Button>
        ) : null}
      </div>
    </FormActionsBar>
  )
}
