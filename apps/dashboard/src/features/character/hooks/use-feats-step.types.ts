import type { CharacterBuilderNavigateToStep } from '../lib/builder/character-builder-navigation-options'
import type { BuilderStepSessionMutations } from '../session/builder-step-session-mutations.types'
import type { BuilderStepResolvedProps } from '../lib/builder/builder-step-props.types'
import type { CharacterBuilderDraft } from '@rpg/contracts'

export type FeatsStepProps = BuilderStepResolvedProps &
  Pick<BuilderStepSessionMutations, 'applyGraphChange'> & {
    onNavigateToStep: CharacterBuilderNavigateToStep
    onStepComplete: (patch?: Partial<CharacterBuilderDraft>) => void
    featsOccurrenceKey?: string
    onFeatsOccurrenceFocusConsumed?: () => void
  }

export type UseFeatsStepProps = Pick<FeatsStepProps, 'resolution' | 'applyGraphChange'>

export type FeatPickerIntent =
  | { mode: 'add'; occurrenceKey: string }
  | { mode: 'change'; occurrenceKey: string }
  | { mode: 'details'; occurrenceKey: string; featId: string }

export type FeatInlineEditorContinueActions = {
  tryApply: () => boolean
  focusInvalid?: () => void
}
