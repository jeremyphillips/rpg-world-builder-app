import { z } from 'zod'

import { keysFromEntries } from '../vocab/enum-schema'
import type { GameTermEntry } from '../vocab/types'

// ---------------------------------------------------------------------------
// Light exposure — sunlight vs illumination level for circumstances and traits.
// Not the shedding-light radius trait; not a creature-trait config vocabulary.
// ---------------------------------------------------------------------------

export const ILLUMINATION_LEVEL_ENTRIES = {
  bright: {
    label: 'Bright Light',
    description: 'Bright Light illumination.',
    sentence: {
      singular: 'Bright Light',
      plural: 'Bright Light',
    },
  },
  dim: {
    label: 'Dim Light',
    description: 'Dim Light illumination.',
    sentence: {
      singular: 'Dim Light',
      plural: 'Dim Light',
    },
  },
  darkness: {
    label: 'Darkness',
    description: 'Darkness illumination.',
    sentence: {
      singular: 'Darkness',
      plural: 'Darkness',
    },
  },
} as const satisfies Record<string, GameTermEntry>

export type IlluminationLevel = keyof typeof ILLUMINATION_LEVEL_ENTRIES

export const ILLUMINATION_LEVEL_IDS = keysFromEntries(ILLUMINATION_LEVEL_ENTRIES)

export const illuminationLevelSchema = z.enum(ILLUMINATION_LEVEL_IDS)

export const lightExposureSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('sunlight') }),
  z.object({ kind: z.literal('illumination'), level: illuminationLevelSchema }),
])

export type LightExposure = z.infer<typeof lightExposureSchema>

/** Rules phrase after “while” / “in” (e.g. “in sunlight”, “in Bright Light”). */
export function formatLightExposureInPhrase(exposure: LightExposure): string {
  if (exposure.kind === 'sunlight') return 'in sunlight'
  const level = ILLUMINATION_LEVEL_ENTRIES[exposure.level].sentence.singular
  return `in ${level}`
}

export function getIlluminationLevelLabel(level: IlluminationLevel): string {
  return ILLUMINATION_LEVEL_ENTRIES[level].label
}
