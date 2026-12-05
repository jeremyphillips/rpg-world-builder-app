import { useMemo } from 'react'

import {
  resolveCharacterBuild,
  type CharacterBuildContext,
  type CharacterBuildResolution,
  type CharacterBuilderDraft,
} from '@rpg/contracts'

/** Memoized build resolution for the active draft and context. */
export function useCharacterBuildResolution(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): CharacterBuildResolution {
  return useMemo(() => resolveCharacterBuild(draft, context), [context, draft])
}
