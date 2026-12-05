import type { CharacterBuildResolution } from './resolution/resolve-character-build'
import type { CharacterBuilderStepId } from '../../character-builder/step-ids'

// ---------------------------------------------------------------------------
// Shared options for validation phases that need step context.
// ---------------------------------------------------------------------------

export type CharacterBuildEngineOptions = {
  /** Memoized resolution from the shell; when omitted, validators resolve internally. */
  resolution?: CharacterBuildResolution
  /** Required when `phase` is `stepSubmit`. */
  stepId?: CharacterBuilderStepId
}
