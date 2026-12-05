import { useMemo } from 'react'

import {
  buildCharacterPreviewFromResolution,
  type CharacterBuildResolution,
  type CharacterBuildPreview,
} from '@rpg/contracts'

/** Memoized preview model derived from a memoized build resolution. */
export function useCharacterPreview(resolution: CharacterBuildResolution): CharacterBuildPreview {
  return useMemo(() => buildCharacterPreviewFromResolution(resolution), [resolution])
}
