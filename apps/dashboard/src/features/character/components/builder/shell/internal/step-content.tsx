import type {
  CharacterBuilderDraft,
  CharacterBuildResolution,
  EquipmentPickerFocusIntent,
} from '@rpg/contracts'
import type {
  CharacterBuilderStepId,
  CharacterBuildValidationIssue,
} from '@rpg/contracts/rpg/character-builder'

import type { CharacterBuilderNavigateToStep } from '../../../../lib/builder/character-builder-navigation-options'
import type { BuilderSessionGraphChangeFeedback } from '../../../../session/builder-session.types'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'
import { CHARACTER_BUILDER_STEP_PRESENTATION } from './character-builder-step-presentation'

/**
 * Dispatcher-owned bag from shell → presentation adapters.
 * Individual steps must not extend this type; adapters pick each step’s declared contract.
 * Step reads of draft/context always come from `resolution` in the adapters.
 */
export type CharacterBuilderStepContentProps = {
  stepId: CharacterBuilderStepId
  resolution: CharacterBuildResolution
  validationIssues: readonly CharacterBuildValidationIssue[]
  validationAlertHeading: string
  graphChangeProposalOpen: boolean
  graphChangeFeedback: BuilderSessionGraphChangeFeedback | null
  onDismissGraphChangeFeedback: () => void
  onCatalogRefetch?: () => void
  onStepComplete: (patch?: Partial<CharacterBuilderDraft>) => void
  onFormContinueValidationFailed: (patch: Partial<CharacterBuilderDraft>) => void
  onNavigateToStep: CharacterBuilderNavigateToStep
  equipmentPickerFocus?: EquipmentPickerFocusIntent
  onEquipmentPickerFocusConsumed?: () => void
  featsOccurrenceKey?: string
  onFeatsOccurrenceFocusConsumed?: () => void
} & BuilderStepSessionMutations

export function CharacterBuilderStepContent(props: CharacterBuilderStepContentProps) {
  const { render } = CHARACTER_BUILDER_STEP_PRESENTATION[props.stepId]
  return render(props)
}
