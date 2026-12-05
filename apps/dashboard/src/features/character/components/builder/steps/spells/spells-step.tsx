import { useSpellsStep } from '../../../../hooks/use-spells-step'
import type { SpellsStepProps } from '../../../../hooks/use-spells-step.types'
import { SpellsStepView } from './spells-step-view'

export type { SpellsStepProps } from '../../../../hooks/use-spells-step.types'

export function SpellsStep(props: SpellsStepProps) {
  const step = useSpellsStep(props)

  return (
    <SpellsStepView
      validationIssues={props.validationIssues}
      onNavigateToStep={props.onNavigateToStep}
      applyChoiceSelection={props.applyChoiceSelection}
      step={step}
    />
  )
}
