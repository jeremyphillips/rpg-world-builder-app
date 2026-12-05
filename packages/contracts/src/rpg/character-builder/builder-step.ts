import type { CharacterBuilderStepId } from './step-ids'

// ---------------------------------------------------------------------------
// BuilderStepStatus — the computed display state of a wizard step.
// ---------------------------------------------------------------------------

export type BuilderStepStatus =
  /** All required fields/choices for this step are set. */
  | 'complete'
  /** The step is currently open/focused (`draft.currentStepId` matches). */
  | 'active'
  /** Visited or upcoming but not yet fully filled. */
  | 'incomplete'
  /**
   * Choice-dependent step (proficiencies, equipment, spells) where
   * mechanical resolution is unavailable (null or choices unavailable).
   */
  | 'deferred'

// ---------------------------------------------------------------------------
// BuilderStep — static display metadata for rail rendering and navigation.
// ---------------------------------------------------------------------------

export type BuilderStep = {
  id: CharacterBuilderStepId
  /** Short label shown in the step rail. */
  label: string
  /** Step subhead shown under the title in the main panel (`BuilderStepFrame`). */
  description: string
  /** Optional tighter copy for the step rail; omitted when identical to `description`. */
  compactDescription?: string
}
