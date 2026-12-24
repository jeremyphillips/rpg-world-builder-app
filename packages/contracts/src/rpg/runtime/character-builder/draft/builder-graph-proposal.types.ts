import type { Ability } from '../../../vocab/ability'

import type { FeatPickConfiguration } from './feat-pick-configuration'

export type BuilderGraphChange =
  | { type: 'setSpecies'; speciesId: string | undefined }
  | { type: 'setHeritage'; heritageId: string | undefined; choiceSetId: string }
  | { type: 'setClass'; classId: string | undefined }
  | { type: 'setSubclass'; subclassId: string | undefined }
  | { type: 'setLevel'; level: number }
  | {
      type: 'setFeatSelection'
      occurrenceKey: string
      featId: string | undefined
    }
  | {
      type: 'setFeatConfiguration'
      occurrenceKey: string
      configuration: FeatPickConfiguration | undefined
    }
  | {
      type: 'setAbilityScores'
      scores: Partial<Record<Ability, number>>
    }

/** Identity cleared by structural edits, independent of choice-set pruning. */
export type BuilderStructuralIdentityLoss =
  | { kind: 'heritage'; label: string; group: string }
  | { kind: 'equipment'; label: string }
  | {
      kind: 'subclass'
      subclassId: string
      /** Localized display name resolved from catalog when the proposal was built. */
      label: string
    }

/** Resolved labels for graph-change confirmation copy (no raw ids). */
export type BuilderGraphPresentationReferences = {
  committedClassName?: string
  proposedClassName?: string
  committedSubclassName?: string
  proposedSubclassName?: string
  committedLevel?: number
  proposedLevel?: number
  committedSpeciesName?: string
  proposedSpeciesName?: string
  heritageAction?: string
  committedHeritageName?: string
  proposedHeritageName?: string
  committedFeatName?: string
  proposedFeatName?: string
}

export type BuilderGraphProposalPayload = {
  change: BuilderGraphChange
  structuralLosses: readonly BuilderStructuralIdentityLoss[]
  presentation: BuilderGraphPresentationReferences
}
