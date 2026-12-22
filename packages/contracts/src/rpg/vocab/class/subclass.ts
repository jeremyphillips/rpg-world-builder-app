import type { VocabularyTerm } from '../types'
import { getTermSentenceForm, vocabularyTermLabel } from '../types'

// ---------------------------------------------------------------------------
// Class subclass — player-facing optional specialization (not a catalog type).
// ---------------------------------------------------------------------------

export const CLASS_SUBCLASS_TERM = {
  label: 'Subclass',
  description: 'Optional class specialization chosen at higher levels.',
  sentence: {
    singular: 'subclass',
    plural: 'subclasses',
  },
} as const satisfies VocabularyTerm

export function getClassSubclassLabel(): string {
  return CLASS_SUBCLASS_TERM.label
}

export function getClassSubclassSentenceForm(count = 1): string {
  return getTermSentenceForm(CLASS_SUBCLASS_TERM, count)
}

export function getClassSubclassKindLabel(): string {
  return vocabularyTermLabel(CLASS_SUBCLASS_TERM, {
    number: 'singular',
    casing: 'title',
  })
}

export function getClassSubclassOptionalHeading(): string {
  return `${getClassSubclassLabel()} (optional)`
}
