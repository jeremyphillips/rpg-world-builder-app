import { useMemo } from 'react'

import { resolveReviewBlockingSummary } from '@rpg/contracts'
import { Text } from '@rpg/ui'

import { useCharacterPreview } from '../../../../hooks/use-character-preview'
import { resolveReviewReadyMessage } from '../../../../lib/builder-preview/review-step-display'
import { BuilderStepFrame } from '../shared/builder-step-frame'
import { ReviewAdvisoryWarnings } from './review-advisory-warnings'
import { useCharacterBuildAdvisoriesValue } from '../../../../hooks/use-character-build-advisories-context'
import { ReviewRequiredItems } from './review-required-items'
import { ReviewStepSummary } from './review-step-summary'

import type { CharacterBuilderNavigateToStep } from '../../../../lib/builder/character-builder-navigation-options'
import type { BuilderStepResolvedProps } from '../../../../lib/builder/builder-step-props.types'

export type ReviewStepProps = BuilderStepResolvedProps & {
  validationHeading: string
  onNavigateToStep: CharacterBuilderNavigateToStep
}

export function ReviewStep({
  resolution,
  validationIssues,
  validationHeading,
  onNavigateToStep,
}: ReviewStepProps) {
  const { draft, context } = resolution
  const preview = useCharacterPreview(resolution)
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
        <ReviewAdvisoryWarnings advisories={advisories} notes={preview.warnings} />
        {readyMessage ? <Text variant="muted">{readyMessage}</Text> : null}
      </div>
    </BuilderStepFrame>
  )
}
