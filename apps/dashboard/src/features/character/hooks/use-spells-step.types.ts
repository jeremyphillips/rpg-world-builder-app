import type { CharacterBuilderNavigateToStep } from '../lib/builder/character-builder-navigation-options'
import type { BuilderStepSessionMutations } from '../session/builder-step-session-mutations.types'
import type { BuilderStepResolvedProps } from '../lib/builder/builder-step-props.types'

export type SpellsStepProps = BuilderStepResolvedProps & {
  onNavigateToStep: CharacterBuilderNavigateToStep
} & Pick<BuilderStepSessionMutations, 'applyChoiceSelection'>
