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
  /** Resolution-backed steps read draft/context only via `resolution`. */
  resolution?: never
}

/**
 * Mechanical inputs that must not be passed alongside `resolution` on step surfaces.
 * Catalog slices, preview, draft, and context are derived from `resolution` in the step or hook.
 */
type BuilderStepResolvedParallelReadsForbidden = {
  draft?: never
  context?: never
  preview?: never
  spellsById?: never
}

/**
 * Reads for steps that consume `CharacterBuildResolution`.
 * Draft and context are taken only from `resolution` (same references used to resolve).
 */
export type BuilderStepResolvedProps = {
  resolution: CharacterBuildResolution
  validationIssues: readonly CharacterBuildValidationIssue[]
} & BuilderStepResolvedParallelReadsForbidden

/** Form-continue callbacks for presentation `continue: 'form'` steps. */
export type BuilderStepFormContinueProps = {
  onStepComplete: (patch: Partial<CharacterBuilderDraft>) => void
  onFormContinueValidationFailed: (patch: Partial<CharacterBuilderDraft>) => void
}
