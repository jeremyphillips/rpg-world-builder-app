import {
  createNpcRequestInputSchema,
  type CreateNpcRequestInput,
} from '../rpg/runtime/character/input/create-npc-input'
import type { CharacterImportResult } from './adapter/character-import-result.schema'
import {
  assembleImportCreateCharacterInput,
  type CharacterImportFinalizeOptions,
} from './assemble-import-create-input'

/**
 * Maps an adapted `CharacterImportResult` to a campaign NPC create request.
 * Sheet assembly matches PC import; ownership fields are omitted for the wire shape.
 * Import is snapshot adaptation — not builder `resolveCharacterBuild`.
 */
export function finalizeNpcCharacterImport(
  result: CharacterImportResult,
  options: CharacterImportFinalizeOptions,
): CreateNpcRequestInput {
  const pcInput = assembleImportCreateCharacterInput(result, options)
  const { characterType: _characterType, ...request } = pcInput
  return createNpcRequestInputSchema.parse(request)
}
