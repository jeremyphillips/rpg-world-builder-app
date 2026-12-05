import type {
  CharacterBuildContext,
  CharacterBuilderDraft,
  CharacterBuildResolution,
  EquipmentPickerFocusIntent,
} from '@rpg/contracts'
import type { CharacterBuildValidationIssue } from '@rpg/contracts/rpg/character-builder'

import type { CharacterBuilderNavigateToStep } from '../../../../lib/builder/character-builder-navigation-options'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'

export type EquipmentStepProps = {
  context: CharacterBuildContext
  draft: CharacterBuilderDraft
  resolution: CharacterBuildResolution
  validationIssues: readonly CharacterBuildValidationIssue[]
  onNavigateToStep: CharacterBuilderNavigateToStep
  equipmentPickerFocus?: EquipmentPickerFocusIntent
  onEquipmentPickerFocusConsumed?: () => void
} & Pick<BuilderStepSessionMutations, 'applyChoiceSelection' | 'applyEquipmentAction'>
