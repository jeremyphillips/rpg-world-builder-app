import type { CharacterBuildCompleteness } from './build-completeness'
import { DEFAULT_CHARACTER_BUILD_COMPLETENESS } from './build-completeness'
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
  /** Full builder requirements vs reduced Quick NPC policy. Defaults to `full`. */
  completeness?: CharacterBuildCompleteness
}

export function resolveCharacterBuildCompleteness(
  options: CharacterBuildEngineOptions = {},
): CharacterBuildCompleteness {
  return options.completeness ?? DEFAULT_CHARACTER_BUILD_COMPLETENESS
}
