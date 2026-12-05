import { useMemo } from 'react'

import {
  resolveReviewBlockingSummary,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterBuildPreview,
  type CharacterBuildResolution,
} from '@rpg/contracts'
import type { CharacterBuildValidationIssue } from '@rpg/contracts/rpg/character-builder'
import { Text } from '@rpg/ui'

import { resolveReviewReadyMessage } from '../../../../lib/builder-preview/review-step-display'
import { BuilderStepFrame } from '../shared/builder-step-frame'
import { ReviewAdvisoryWarnings } from './review-advisory-warnings'
import { useCharacterBuildAdvisoriesValue } from '../../../../hooks/use-character-build-advisories-context'
import { ReviewRequiredItems } from './review-required-items'
import { ReviewStepSummary } from './review-step-summary'

import type { CharacterBuilderNavigateToStep } from '../../../../lib/builder/character-builder-navigation-options'

export type ReviewStepProps = {
  context: CharacterBuildContext
  draft: CharacterBuilderDraft
  preview: CharacterBuildPreview | null
  resolution: CharacterBuildResolution
  validationIssues?: readonly CharacterBuildValidationIssue[]
  validationHeading: string
  onNavigateToStep: CharacterBuilderNavigateToStep
}

export function ReviewStep({
  context,
  draft,
  preview,
  resolution,
  validationIssues = [],
  validationHeading,
  onNavigateToStep,
}: ReviewStepProps) {
  const advisories = useCharacterBuildAdvisoriesValue()
  const blockingSummary = useMemo(
    () => resolveReviewBlockingSummary(draft, context, resolution, validationIssues),
    [context, draft, resolution, validationIssues],
  )

  const readyMessage = useMemo(
    () => resolveReviewReadyMessage(draft, context, blockingSummary.alertIssues, resolution),
    [blockingSummary.alertIssues, context, draft, resolution],
  )

  return (
    <BuilderStepFrame
      stepId="review"
      validationIssues={blockingSummary.alertIssues}
      validationHeading={validationHeading}
    >
      <div className="space-y-6">
        <ReviewStepSummary context={context} draft={draft} preview={preview} />
        <ReviewRequiredItems
          requiredItems={blockingSummary.requiredItems}
          onNavigateToStep={onNavigateToStep}
        />
        <ReviewAdvisoryWarnings advisories={advisories} notes={preview?.warnings ?? []} />
        {readyMessage ? <Text variant="muted">{readyMessage}</Text> : null}
      </div>
    </BuilderStepFrame>
  )
}
