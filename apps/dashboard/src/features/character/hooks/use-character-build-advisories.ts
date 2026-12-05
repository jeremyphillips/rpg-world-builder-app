import { useMemo } from 'react'

import {
  resolveCharacterBuildAdvisoriesForDraft,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
} from '@rpg/contracts'
import type { CharacterBuildAdvisory } from '@rpg/contracts/rpg/character-builder'

/** Live advisories for the builder draft — same resolver Create uses at click time. */
export function useCharacterBuildAdvisories(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): readonly CharacterBuildAdvisory[] {
  return useMemo(() => resolveCharacterBuildAdvisoriesForDraft(draft, context), [context, draft])
}
