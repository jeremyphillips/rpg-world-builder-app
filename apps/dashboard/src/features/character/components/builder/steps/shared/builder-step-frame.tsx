import type { ReactNode } from 'react'

import {
  BUILDER_STEPS,
  characterBuilderValidationMessages,
  formatFieldMessage,
} from '@rpg/contracts'
import type {
  CharacterBuilderStepId,
  CharacterBuildValidationIssue,
} from '@rpg/contracts/rpg/character-builder'
import { cn, Heading, panelVariants, Text } from '@rpg/ui'

import { CharacterBuilderValidationAlert } from '../../shell/chrome/validation-alert'
import { characterBuilderStepPanelClasses } from '../../shell/character-builder-shell.variants'

const DEFAULT_STEP_VALIDATION_HEADING = formatFieldMessage(
  characterBuilderValidationMessages.completeRequiredFields(),
)

export type BuilderStepFrameProps = {
  stepId: CharacterBuilderStepId
  validationIssues?: readonly CharacterBuildValidationIssue[]
  validationHeading?: string
  /** When false, hide the step metadata description (shared catalog selection after commit). */
  showStepDescription?: boolean
  children: ReactNode
}

export function BuilderStepFrame({
  stepId,
  validationIssues = [],
  validationHeading,
  showStepDescription = true,
  children,
}: BuilderStepFrameProps) {
  const step = BUILDER_STEPS.find((entry) => entry.id === stepId)
  if (!step) return null

  return (
    <section
      aria-labelledby="character-builder-step-heading"
      className={cn(
        characterBuilderStepPanelClasses,
        panelVariants({ tone: 'quiet', density: 'spacious' }),
        'space-y-4',
      )}
    >
      <div className="space-y-1">
        <Heading variant="section" as="h2" id="character-builder-step-heading">
          {step.label}
        </Heading>
        {showStepDescription ? <Text variant="muted">{step.description}</Text> : null}
      </div>

      <CharacterBuilderValidationAlert
        issues={validationIssues}
        heading={validationHeading ?? DEFAULT_STEP_VALIDATION_HEADING}
      />
      {children}
    </section>
  )
}
