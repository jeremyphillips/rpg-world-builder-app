import { cn } from '@rpg/ui'

import type { EntitySurfaceEdges } from '../../../anatomy/entity-surface-edges.lib'

function entityCardSurfaceEdgeModifiers(edges: EntitySurfaceEdges): string {
  return cn(
    edges.start === 'utility' && 'dash-entity-surface--start-utility',
    edges.end === 'utility' && 'dash-entity-surface--end-utility',
  )
}

function entityCardLeadingModifier(leadingUtilityCount: number): string | undefined {
  if (leadingUtilityCount <= 0) return undefined
  if (leadingUtilityCount === 1) return 'dash-entity-surface--leading-1'
  return 'dash-entity-surface--leading-2'
}

/** Perimeter shell — tone/state chrome comes from `cardSurfaceVariants` on the frame host. */
export function entityCardFrameClassName({
  edges,
  leadingUtilityCount = 0,
}: {
  density: 'compact' | 'comfortable' | 'spacious'
  edges: EntitySurfaceEdges
  leadingUtilityCount?: number
}): string {
  return cn(
    'dash-entity-card',
    entityCardSurfaceEdgeModifiers(edges),
    entityCardLeadingModifier(leadingUtilityCount),
  )
}
