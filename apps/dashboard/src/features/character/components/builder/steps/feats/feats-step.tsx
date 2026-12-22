import { useEffect } from 'react'

import { registerBuilderFormContinueHandler } from '../../../../lib/builder/builder-form-continue-registry'
import { FeatsStepView } from './feats-step-view'
import { useFeatsStep } from '../../../../hooks/use-feats-step'
import type { FeatsStepProps } from '../../../../hooks/use-feats-step.types'

export type { FeatsStepProps } from '../../../../hooks/use-feats-step.types'

export function FeatsStep({
  onStepComplete,
  resolution,
  applyGraphChange,
  ...props
}: FeatsStepProps) {
  const step = useFeatsStep({ resolution, applyGraphChange })

  useEffect(() => {
    return registerBuilderFormContinueHandler('feats', async () => {
      const editorResult = step.submitInlineEditorForContinue()
      if (editorResult === 'invalid' || editorResult === 'blocked') return
      onStepComplete()
    })
  }, [onStepComplete, step.submitInlineEditorForContinue])

  return (
    <FeatsStepView
      validationIssues={props.validationIssues}
      onNavigateToStep={props.onNavigateToStep}
      featsOccurrenceKey={props.featsOccurrenceKey}
      onFeatsOccurrenceFocusConsumed={props.onFeatsOccurrenceFocusConsumed}
      step={step}
    />
  )
}
