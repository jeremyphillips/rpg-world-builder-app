import {
  finalizePcCharacterBuild,
  isCharacterBuildFinalizationError,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CreateCharacterInput,
} from '@rpg/contracts'

import { HttpError } from '../../../lib/http-error'

export const PC_CHARACTER_BUILD_INVALID_CODE = 'pc_character_build_invalid' as const

/** Runs {@link finalizePcCharacterBuild} and maps validation failures to HTTP 400. */
export function finalizePcCharacterDraftForPersist(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): CreateCharacterInput {
  try {
    return finalizePcCharacterBuild(draft, context)
  } catch (error) {
    if (isCharacterBuildFinalizationError(error)) {
      throw new HttpError(
        400,
        PC_CHARACTER_BUILD_INVALID_CODE,
        'Character build is not valid for create.',
        { issues: error.validationIssues },
      )
    }
    throw error
  }
}
