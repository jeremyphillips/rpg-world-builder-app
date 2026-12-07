import {
  ApiError,
  contentDeletionResultSchema,
  fetchCsrfToken,
  getCharacterBuilderChromeMessages,
  type CharacterMediaPatchInput,
  type CharacterRoutingContextResponse,
  type ContentDeletionResult,
  type CreatePcCharacterBody,
  type PcCharacter,
  type PcCharacterListItem,
  type SystemRulesetId,
} from '@rpg/contracts'

import { CSRF_HEADER, patchJson, postJson, request } from '@/lib/api-client'

const PATCH_CHARACTER_MEDIA_ERROR = 'Could not update character images.'

const CREATE_CHARACTER_ERROR = getCharacterBuilderChromeMessages('standalone_pc').createErrorDefault
const DELETE_CHARACTER_ERROR = 'Could not delete character.'
const LIST_CHARACTERS_ERROR = 'Could not load characters.'
const GET_CHARACTER_ERROR = 'Could not load character.'

export async function createCharacter(input: CreatePcCharacterBody): Promise<PcCharacter> {
  const { character } = await postJson<{ character: PcCharacter }>(
    '/api/characters',
    input,
    CREATE_CHARACTER_ERROR,
  )
  return character
}

export async function listCharacters(): Promise<PcCharacterListItem[]> {
  const { characters } = await request<{ characters: PcCharacterListItem[] }>(
    '/api/characters',
    undefined,
    LIST_CHARACTERS_ERROR,
  )
  return characters
}

export async function patchCharacterMedia(
  characterId: string,
  patch: CharacterMediaPatchInput,
): Promise<PcCharacter> {
  const { character } = await patchJson<{ character: PcCharacter }>(
    `/api/characters/${encodeURIComponent(characterId)}/media`,
    patch,
    PATCH_CHARACTER_MEDIA_ERROR,
  )
  return character
}

export async function getCharacter(characterId: string): Promise<PcCharacter> {
  const { character } = await request<{ character: PcCharacter }>(
    `/api/characters/${characterId}`,
    undefined,
    GET_CHARACTER_ERROR,
  )
  return character
}

export async function getCharacterRoutingContext(
  characterId: string,
): Promise<CharacterRoutingContextResponse> {
  return request<CharacterRoutingContextResponse>(
    `/api/characters/${encodeURIComponent(characterId)}/routing-context`,
    undefined,
    GET_CHARACTER_ERROR,
  )
}

export async function deleteCharacter(characterId: string): Promise<ContentDeletionResult> {
  const csrfToken = await fetchCsrfToken()
  const res = await fetch(`/api/characters/${encodeURIComponent(characterId)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { [CSRF_HEADER]: csrfToken },
  })

  if (res.status === 204) {
    return { status: 'deleted' }
  }

  const body = (await res.json().catch(() => null)) as {
    result?: unknown
    error?: { code?: string; message?: string }
  } | null

  if (res.status === 409) {
    return contentDeletionResultSchema.parse(body?.result)
  }

  throw new ApiError(
    res.status,
    body?.error?.code ?? 'request_error',
    body?.error?.message ?? DELETE_CHARACTER_ERROR,
  )
}

export type { CreatePcCharacterBody, PcCharacter, SystemRulesetId }
