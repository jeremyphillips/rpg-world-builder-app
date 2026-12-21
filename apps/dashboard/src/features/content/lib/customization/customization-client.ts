import {
  ApiError,
  contentOverlayResetAvailabilitySchema,
  contentOverlayResetRequestSchema,
  EXPECTED_OVERLAY_VERSION_FIELD,
  fetchCsrfToken,
  type CatalogOverlayListFailure,
  type ContentCustomizationSummary,
  type ContentOverlayResetAvailability,
  type ContentOverlayResetResult,
  type ContentUsageBlocker,
  type OverlayChangeEntry,
  type OverlayChangeSetIdentityContext,
  type OverlayReadDiagnostics,
} from '@rpg/contracts'

import { CSRF_HEADER } from '@/lib/api-client'

import type { ContentCustomizationQueryData } from './customization.types'

export type ContentCustomizationChangeSetResponse = {
  entityId: string
  summary: ContentCustomizationSummary
  changes?: OverlayChangeEntry[]
  diagnostics?: OverlayReadDiagnostics
  identityContext?: OverlayChangeSetIdentityContext
  failure?: CatalogOverlayListFailure
}

const RESET_RESPONSE_META_KEYS = new Set([
  'postResetReferences',
  'postResetReferenceScanFailed',
  'postResetWriteProjectionFailed',
])

export type ContentOverlayResetResponseBody = ContentOverlayResetResult & Record<string, unknown>

export function parseContentCustomizationResponse(
  body: ContentCustomizationChangeSetResponse,
): ContentCustomizationQueryData {
  if (body.failure) {
    return {
      status: 'unresolved',
      entityId: body.entityId,
      summary: body.summary,
      failure: body.failure,
    }
  }
  return {
    status: 'resolved',
    entityId: body.entityId,
    summary: body.summary,
    changeSet: {
      entries: body.changes ?? [],
      diagnostics: body.diagnostics ?? { identityConflicts: [], orphanedSeedOverrides: [] },
      identityContext: body.identityContext,
    },
  }
}

export async function getContentCustomization(
  campaignId: string,
  routeKey: string,
  entityId: string,
  fallbackMessage?: string,
): Promise<ContentCustomizationQueryData> {
  const csrfToken = await fetchCsrfToken()
  const res = await fetch(
    `/api/campaigns/${campaignId}/content/${routeKey}/${entityId}/customization`,
    {
      credentials: 'include',
      headers: { [CSRF_HEADER]: csrfToken },
    },
  )
  const body = (await res.json().catch(() => null)) as ContentCustomizationChangeSetResponse & {
    error?: { code?: string; message?: string }
  }
  if (!res.ok) {
    throw new ApiError(
      res.status,
      body?.error?.code ?? 'request_error',
      body?.error?.message ?? fallbackMessage ?? 'Could not load campaign changes.',
    )
  }
  return parseContentCustomizationResponse(body)
}

export async function getContentResetAvailability(
  campaignId: string,
  routeKey: string,
  entityId: string,
  fallbackMessage?: string,
): Promise<ContentOverlayResetAvailability> {
  const csrfToken = await fetchCsrfToken()
  const res = await fetch(
    `/api/campaigns/${campaignId}/content/${routeKey}/${entityId}/overlay/reset-availability`,
    {
      credentials: 'include',
      headers: { [CSRF_HEADER]: csrfToken },
    },
  )
  const body = (await res.json().catch(() => null)) as {
    error?: { code?: string; message?: string }
  } | null
  if (!res.ok) {
    throw new ApiError(
      res.status,
      body?.error?.code ?? 'request_error',
      body?.error?.message ?? fallbackMessage ?? 'Could not check reset availability.',
    )
  }
  return contentOverlayResetAvailabilitySchema.parse(body)
}

export function extractOverlayResetEntity<T extends { id: string }>(
  body: Record<string, unknown>,
): T {
  for (const [key, value] of Object.entries(body)) {
    if (RESET_RESPONSE_META_KEYS.has(key)) continue
    if (value && typeof value === 'object' && 'id' in value) {
      return value as T
    }
  }
  throw new ApiError(500, 'invalid_response', 'Overlay reset response did not include an entity.')
}

export type OverlayResetRequestResult<T extends { id: string }> =
  | {
      ok: true
      entity: T
      postResetReferences: ContentUsageBlocker[]
      postResetReferenceScanFailed?: true
      postResetWriteProjectionFailed?: true
    }
  | {
      ok: false
      code: 'reset_blocked'
      blockers: ContentUsageBlocker[]
    }

export async function deleteContentOverlay<T extends { id: string }>(
  campaignId: string,
  routeKey: string,
  entityId: string,
  expectedOverlayVersion: string | null,
  fallbackMessage?: string,
): Promise<OverlayResetRequestResult<T>> {
  const csrfToken = await fetchCsrfToken()
  const payload = contentOverlayResetRequestSchema.parse({
    [EXPECTED_OVERLAY_VERSION_FIELD]: expectedOverlayVersion,
  })
  const res = await fetch(`/api/campaigns/${campaignId}/content/${routeKey}/${entityId}/overlay`, {
    method: 'DELETE',
    credentials: 'include',
    headers: {
      [CSRF_HEADER]: csrfToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
  const body = (await res.json().catch(() => null)) as ContentOverlayResetResponseBody & {
    error?: { code?: string; message?: string; details?: { blockers?: ContentUsageBlocker[] } }
  }

  if (res.status === 409 && body?.error?.code === 'reset_blocked') {
    return {
      ok: false,
      code: 'reset_blocked',
      blockers: body.error.details?.blockers ?? [],
    }
  }

  if (!res.ok) {
    throw new ApiError(
      res.status,
      body?.error?.code ?? 'request_error',
      body?.error?.message ?? fallbackMessage ?? 'Could not reset campaign changes.',
      body?.error?.details,
    )
  }

  const entity = extractOverlayResetEntity<T>(body)
  return {
    ok: true,
    entity,
    postResetReferences: body.postResetReferences ?? [],
    postResetReferenceScanFailed: body.postResetReferenceScanFailed,
    postResetWriteProjectionFailed: body.postResetWriteProjectionFailed,
  }
}
