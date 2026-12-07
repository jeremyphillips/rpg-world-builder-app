import {
  ApiError,
  completeCampaignCharacterAssignmentResultSchema,
  fetchCsrfToken,
  type CompleteCampaignCharacterAssignmentResult,
} from '@rpg/contracts'
import { CSRF_HEADER } from '@/lib/api-client'

/** POST onboarding / assignment endpoints that return outcome bodies on 200 and 409. */
export async function postCampaignCharacterAssignmentResult(
  path: string,
  body: unknown,
  fallbackMessage: string,
): Promise<CompleteCampaignCharacterAssignmentResult> {
  const csrfToken = await fetchCsrfToken()
  const res = await fetch(path, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json', [CSRF_HEADER]: csrfToken },
    body: JSON.stringify(body),
  })

  const data: unknown = await res.json().catch(() => null)

  const outcome = completeCampaignCharacterAssignmentResultSchema.safeParse(data)
  if (outcome.success) {
    return outcome.data
  }

  if (!res.ok) {
    const errorBody = data as {
      error?: { code?: string; message?: string; details?: unknown }
    } | null
    const code = errorBody?.error?.code ?? 'request_error'
    const message = errorBody?.error?.message ?? fallbackMessage
    const details = errorBody?.error?.details

    throw new ApiError(res.status, code, message, details)
  }

  throw new ApiError(res.status, 'request_error', fallbackMessage)
}

export function assertCampaignCharacterAssignmentNavigableResult(
  result: CompleteCampaignCharacterAssignmentResult,
  fallbackMessage: string,
): asserts result is CompleteCampaignCharacterAssignmentResult & {
  outcome: 'applied' | 'idempotent' | 'already_complete' | 'lost_race'
} {
  if (
    result.outcome === 'applied' ||
    result.outcome === 'idempotent' ||
    result.outcome === 'already_complete' ||
    (result.outcome === 'lost_race' && result.currentCharacterId)
  ) {
    return
  }

  if (result.outcome === 'transactions_unavailable') {
    throw new ApiError(503, 'transactions_unavailable', fallbackMessage)
  }

  throw new ApiError(409, 'campaign_character_assignment_outcome', fallbackMessage, result)
}
