import { CUSTOM_CONFIGURATION_LABEL } from '@rpg/contracts'

export type AcquisitionLabelViewContext = 'insideDrillDown' | 'outsideParent'

export type PresentedAcquisitionLabel = {
  label: string
  externalLabel?: string
  searchTerms: readonly string[]
  supportingDescription: string
}

function uniqueSearchTerms(terms: readonly string[]): readonly string[] {
  const seen = new Set<string>()
  const ordered: string[] = []
  for (const term of terms) {
    const normalized = term.trim()
    if (!normalized) continue
    const key = normalized.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    ordered.push(normalized)
  }
  return ordered
}

/** Derives drill-down vs outside-parent copy for a family generic acquisition row. */
export function presentAcquisitionLabel(input: {
  familyLabel: string
  genericDescription: string
  genericSearchTerms?: readonly string[]
  viewContext: AcquisitionLabelViewContext
}): PresentedAcquisitionLabel {
  const searchTerms = uniqueSearchTerms([
    CUSTOM_CONFIGURATION_LABEL,
    ...(input.genericSearchTerms ?? []),
  ])
  const supportingDescription = input.genericDescription

  if (input.viewContext === 'outsideParent') {
    return {
      label: input.familyLabel,
      supportingDescription,
      searchTerms,
    }
  }

  return {
    label: CUSTOM_CONFIGURATION_LABEL,
    externalLabel: input.familyLabel,
    supportingDescription,
    searchTerms,
  }
}
