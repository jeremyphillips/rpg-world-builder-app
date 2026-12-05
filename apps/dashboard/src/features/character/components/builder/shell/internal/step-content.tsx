import type {
  CharacterBuildCatalogIndex,
  CharacterBuildContext,
  BuilderGraphChange,
  CharacterBuilderDraft,
  CharacterBuildPreview,
  CharacterBuildResolution,
  ChoiceSet,
  EquipmentPickerFocusIntent,
} from '@rpg/contracts'
import type {
  CharacterBuilderStepId,
  CharacterBuildValidationIssue,
} from '@rpg/contracts/rpg/character-builder'

import type { CharacterBuilderNavigateToStep } from '../../../../lib/builder/character-builder-navigation-options'
import type { BuilderStepSessionMutations } from '../../../../session/builder-step-session-mutations.types'
import { CHARACTER_BUILDER_STEP_PRESENTATION } from './character-builder-step-presentation'

export type CharacterBuilderStepContentProps = {
  stepId: CharacterBuilderStepId
  context: CharacterBuildContext
  spellsById: CharacterBuildCatalogIndex['spells']
  draft: CharacterBuilderDraft
  preview: CharacterBuildPreview | null
  resolution: CharacterBuildResolution
  resolvedChoiceSets: readonly ChoiceSet[]
  validationIssues: readonly CharacterBuildValidationIssue[]
  validationAlertHeading: string
  onGraphChange: (change: BuilderGraphChange) => void
  onStepComplete: (patch?: Partial<CharacterBuilderDraft>) => void
  onFormContinueValidationFailed: (patch: Partial<CharacterBuilderDraft>) => void
  onNavigateToStep: CharacterBuilderNavigateToStep
  equipmentPickerFocus?: EquipmentPickerFocusIntent
  onEquipmentPickerFocusConsumed?: () => void
} & BuilderStepSessionMutations

export function CharacterBuilderStepContent(props: CharacterBuilderStepContentProps) {
  const { Component } = CHARACTER_BUILDER_STEP_PRESENTATION[props.stepId]
  return <Component {...props} />
}
