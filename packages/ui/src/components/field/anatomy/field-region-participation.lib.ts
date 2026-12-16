import type { ReactNode } from 'react'

import type { FieldControlBand } from './field-control-band.variants'

/** Discriminated control-region participation (D6). Producers declare; layout owners render. */
export type FieldControlRegionParticipation =
  | { kind: 'absent' }
  | { kind: 'semanticOnly'; node: ReactNode }
  | { kind: 'copyOnly'; node: ReactNode }
  | { kind: 'interactive'; band?: FieldControlBand }

export const DEFAULT_INTERACTIVE_CONTROL_PARTICIPATION: FieldControlRegionParticipation = {
  kind: 'interactive',
  band: 'single-line',
}

export function fieldControlParticipationDataAttribute(
  participation: FieldControlRegionParticipation,
): string {
  switch (participation.kind) {
    case 'absent':
      return 'absent'
    case 'semanticOnly':
      return 'semantic-only'
    case 'copyOnly':
      return 'copy-only'
    case 'interactive':
      return 'interactive'
  }
}

export function resolveFieldControlRegionParticipation(input: {
  participation?: FieldControlRegionParticipation
  controlBand: FieldControlBand
}): FieldControlRegionParticipation {
  if (input.participation) return input.participation
  return { kind: 'interactive', band: input.controlBand }
}

/** Whether the control region mounts and participates in column spacing. */
export function fieldControlRegionParticipates(
  participation: FieldControlRegionParticipation,
): boolean {
  return participation.kind !== 'absent'
}

/** Invalid combinations reject at runtime in dev. */
export function assertValidControlRegionParticipation(
  participation: FieldControlRegionParticipation,
): void {
  if (process.env.NODE_ENV === 'production') return
  if (participation.kind === 'copyOnly' && participation.node == null) {
    console.error('[Field] copyOnly participation requires content')
  }
  if (participation.kind === 'semanticOnly' && participation.node == null) {
    console.error('[Field] semanticOnly participation requires content')
  }
  if (participation.kind === 'interactive' && 'node' in participation) {
    console.error('[Field] interactive participation cannot carry copy-only node content')
  }
}
