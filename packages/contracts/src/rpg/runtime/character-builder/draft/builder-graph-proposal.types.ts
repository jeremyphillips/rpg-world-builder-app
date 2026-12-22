export type BuilderGraphChange =
  | { type: 'setSpecies'; speciesId: string | undefined }
  | { type: 'setHeritage'; heritageId: string; choiceSetId: string }
  | { type: 'setClass'; classId: string | undefined }
  | { type: 'setSubclass'; subclassId: string | undefined }
  | { type: 'setLevel'; level: number }

/** Identity cleared by structural edits, independent of choice-set pruning. */
export type BuilderStructuralIdentityLoss = {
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
  committedHeritageName?: string
  proposedHeritageName?: string
}

export type BuilderGraphProposalPayload = {
  change: BuilderGraphChange
  structuralLosses: readonly BuilderStructuralIdentityLoss[]
  presentation: BuilderGraphPresentationReferences
}
