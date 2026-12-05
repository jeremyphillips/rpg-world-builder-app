import type {
  CharacterBuildContext,
  CharacterBuilderDraft,
  CharacterBuildResolution,
} from '@rpg/contracts'
import type { CharacterBuildValidationIssue } from '@rpg/contracts/rpg/character-builder'

/**
 * Universal reads for steps that do not consume mechanical resolution.
 * Resolution-backed steps use {@link BuilderStepResolvedProps} instead so draft/context
 * cannot disagree with the resolved build.
 */
export type BuilderStepBaseProps = {
  context: CharacterBuildContext
  draft: CharacterBuilderDraft
  validationIssues: readonly CharacterBuildValidationIssue[]
}

/**
 * Reads for steps that consume `CharacterBuildResolution`.
 * Draft and context are taken only from `resolution` (same references used to resolve).
 */
export type BuilderStepResolvedProps = {
  resolution: CharacterBuildResolution
  validationIssues: readonly CharacterBuildValidationIssue[]
}

/** Form-continue callbacks for presentation `continue: 'form'` steps. */
export type BuilderStepFormContinueProps = {
  onStepComplete: (patch: Partial<CharacterBuilderDraft>) => void
  onFormContinueValidationFailed: (patch: Partial<CharacterBuilderDraft>) => void
}
