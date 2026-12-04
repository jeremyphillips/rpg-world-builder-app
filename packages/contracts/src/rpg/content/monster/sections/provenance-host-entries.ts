import {
  mergeLegendaryActionsBlock,
  readLegendaryActionsBlockFromUnknown,
} from './action-section-access'

/** Nested entry arrays (keyed by stable `id`) that may carry entry provenance. */
export type ProvenanceEntryHostPath =
  | 'actions'
  | 'bonusActions'
  | 'reactions'
  | 'legendaryActions'
  | 'traits'

function writeLegendaryProvenanceHost(
  body: Record<string, unknown>,
  entries: unknown,
): Record<string, unknown> {
  const preserved = readLegendaryActionsBlockFromUnknown(body.legendaryActions)
  const actions = Array.isArray(entries) ? entries : []
  return {
    ...body,
    legendaryActions: mergeLegendaryActionsBlock(preserved, actions),
  }
}

/** Reads one registered host. Paths are a closed switch, not a generic walk. */
export function readProvenanceHostEntries(
  body: Record<string, unknown>,
  path: ProvenanceEntryHostPath,
): unknown {
  switch (path) {
    case 'actions':
      return body.actions
    case 'bonusActions':
      return body.bonusActions
    case 'reactions':
      return body.reactions
    case 'legendaryActions':
      return (
        readLegendaryActionsBlockFromUnknown(body.legendaryActions)?.actions ??
        body.legendaryActions
      )
    case 'traits':
      return body.traits
  }
}

export function writeProvenanceHostEntries(
  body: Record<string, unknown>,
  path: ProvenanceEntryHostPath,
  entries: unknown,
): Record<string, unknown> {
  switch (path) {
    case 'actions':
      return { ...body, actions: entries }
    case 'bonusActions':
      return { ...body, bonusActions: entries }
    case 'reactions':
      return { ...body, reactions: entries }
    case 'legendaryActions':
      return writeLegendaryProvenanceHost(body, entries)
    case 'traits':
      return { ...body, traits: entries }
  }
}
