import type {
  CharacterBuildContext,
  CharacterBuilderDraft,
  CharacterBuildResolution,
} from '@rpg/contracts'
import type { CharacterBuildValidationIssue } from '@rpg/contracts/rpg/character-builder'

import type { CharacterBuilderNavigateToStep } from '../lib/builder/character-builder-navigation-options'
import type { BuilderStepSessionMutations } from '../session/builder-step-session-mutations.types'

export type ProficienciesStepProps = {
  context: CharacterBuildContext
  draft: CharacterBuilderDraft
  resolution: CharacterBuildResolution
  validationIssues: readonly CharacterBuildValidationIssue[]
  onNavigateToStep: CharacterBuilderNavigateToStep
} & Pick<BuilderStepSessionMutations, 'applyChoiceSelection'>
