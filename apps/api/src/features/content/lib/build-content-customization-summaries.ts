import {
  applyStoredOverlay,
  buildCustomizationSummary,
  emptyOverlayChangeCounts,
  encodeOverlayVersionFromPatchDocument,
  parseStoredOverlayInput,
  patchDocumentMissingGeneration,
  resolveSystemOverlayChangeSummary,
  resolveSystemOverlayChanges,
  storedOverlayHasPatch,
  unpatchedContentCustomizationSummary,
  type CatalogOverlayListFailure,
  type ContentCustomizationSummary,
  type OverlayChangeEntry,
  type OverlayChangeSetIdentityContext,
  type OverlayReadDiagnostics,
  type SystemOverlayParticipantId,
  type SystemRulesetId,
} from '@rpg/contracts'

import { findCampaignById } from '../../campaign'
import {
  loadSystemContent,
  loadSystemContentPatches,
  type ContentTypeConfig,
} from './content-type-config'
import { contentEntityBody, overlayPolicyForValidationIntent } from './resolve-system-overlay.lib'
import type { OverlayPatch } from './resolve-catalog'

const EMPTY_OVERLAY_DIAGNOSTICS: OverlayReadDiagnostics = {
  identityConflicts: [],
  orphanedSeedOverrides: [],
}

function readOverlayVersionFromPatch(patch: OverlayPatch | undefined): string | null {
  if (!patch || patchDocumentMissingGeneration(patch.generation)) return null
  return encodeOverlayVersionFromPatchDocument({
    generation: patch.generation,
    patch: patch.patch,
  })
}

function persistedNoOpCustomizationSummary(
  overlayVersion: string | null,
  hasDiagnostics: boolean,
): ContentCustomizationSummary {
  return {
    state: 'unmodified',
    storedPatch: 'present',
    hasDiagnostics,
    counts: emptyOverlayChangeCounts(),
    overlayVersion,
  }
}

export function customizationSummaryForOverlayFailure(
  patch: OverlayPatch | undefined,
): ContentCustomizationSummary {
  return buildCustomizationSummary({
    entries: [],
    diagnostics: EMPTY_OVERLAY_DIAGNOSTICS,
    storedPatch: patch ? 'present' : 'none',
    unresolved: true,
    overlayVersion: readOverlayVersionFromPatch(patch),
  })
}

export type ResolvedContentCustomizationChangeSet = {
  summary: ContentCustomizationSummary
  changes: OverlayChangeEntry[]
  diagnostics: OverlayReadDiagnostics
  identityContext?: OverlayChangeSetIdentityContext
}

export function contentCustomizationChangeSetForResolvedSystemRow(input: {
  participantId: SystemOverlayParticipantId
  seedRecord: Record<string, unknown>
  row: Record<string, unknown>
  patch: OverlayPatch | undefined
}): ResolvedContentCustomizationChangeSet {
  if (!input.patch) {
    return {
      summary: unpatchedContentCustomizationSummary(),
      changes: [],
      diagnostics: EMPTY_OVERLAY_DIAGNOSTICS,
    }
  }

  const overlayVersion = readOverlayVersionFromPatch(input.patch)
  const parsed = parseStoredOverlayInput(input.patch.patch)
  if (!parsed.ok) {
    return {
      summary: customizationSummaryForOverlayFailure(input.patch),
      changes: [],
      diagnostics: EMPTY_OVERLAY_DIAGNOSTICS,
    }
  }

  const stored = parsed.overlay
  if (!storedOverlayHasPatch(stored)) {
    return {
      summary: persistedNoOpCustomizationSummary(overlayVersion, false),
      changes: [],
      diagnostics: EMPTY_OVERLAY_DIAGNOSTICS,
    }
  }

  const policy = overlayPolicyForValidationIntent(input.participantId, 'publish')
  const seedBody = contentEntityBody(input.seedRecord)
  const effectiveBody = contentEntityBody(input.row)
  const applied = applyStoredOverlay(seedBody, stored, policy)
  const diagnostics = applied.ok ? applied.result.diagnostics : EMPTY_OVERLAY_DIAGNOSTICS

  const resolved = resolveSystemOverlayChanges({
    participantId: input.participantId,
    seed: seedBody,
    effective: effectiveBody,
    stored,
    diagnostics,
    touched: stored ?? undefined,
  })

  return {
    summary: {
      ...resolved.summary,
      overlayVersion,
    },
    changes: resolved.ok ? resolved.changeSet.entries : [],
    diagnostics: resolved.ok ? resolved.changeSet.diagnostics : diagnostics,
    identityContext: resolved.ok ? resolved.changeSet.identityContext : undefined,
  }
}

export function customizationSummaryForResolvedSystemRow(input: {
  participantId: SystemOverlayParticipantId
  seedRecord: Record<string, unknown>
  row: Record<string, unknown>
  patch: OverlayPatch | undefined
}): ContentCustomizationSummary {
  if (!input.patch) {
    return unpatchedContentCustomizationSummary()
  }

  const overlayVersion = readOverlayVersionFromPatch(input.patch)
  const parsed = parseStoredOverlayInput(input.patch.patch)
  if (!parsed.ok) {
    return customizationSummaryForOverlayFailure(input.patch)
  }

  const stored = parsed.overlay
  if (!storedOverlayHasPatch(stored)) {
    return persistedNoOpCustomizationSummary(overlayVersion, false)
  }

  const policy = overlayPolicyForValidationIntent(input.participantId, 'publish')
  const seedBody = contentEntityBody(input.seedRecord)
  const effectiveBody = contentEntityBody(input.row)
  const applied = applyStoredOverlay(seedBody, stored, policy)
  const diagnostics = applied.ok ? applied.result.diagnostics : EMPTY_OVERLAY_DIAGNOSTICS

  const summary = resolveSystemOverlayChangeSummary({
    participantId: input.participantId,
    seed: seedBody,
    effective: effectiveBody,
    stored,
    diagnostics,
    touched: stored ?? undefined,
  })

  return {
    ...summary,
    overlayVersion,
  }
}

export async function buildContentCustomizationSummaryMap<T extends { id: string }>(input: {
  readConfig: ContentTypeConfig<T>
  campaignId: string
  systemRows: readonly T[]
  overlayFailures: readonly CatalogOverlayListFailure[]
  viewerIsManager: boolean
}): Promise<Map<string, ContentCustomizationSummary>> {
  const summaries = new Map<string, ContentCustomizationSummary>()
  if (!input.viewerIsManager) {
    return summaries
  }

  const participantId = input.readConfig.overlayParticipantId
  if (!participantId) {
    return summaries
  }

  const campaign = await findCampaignById(input.campaignId)
  if (!campaign) {
    return summaries
  }

  const rulesetId = campaign.rulesetId as SystemRulesetId
  const seedById = new Map(
    loadSystemContent(input.readConfig, rulesetId).map((seed) => [
      seed.id,
      seed as unknown as Record<string, unknown>,
    ]),
  )
  const patchByTarget = new Map(
    (await loadSystemContentPatches(input.readConfig, input.campaignId)).map((patch) => [
      patch.targetId,
      patch,
    ]),
  )

  for (const row of input.systemRows) {
    const record = row as unknown as Record<string, unknown>
    if (record.catalogLayer !== 'system') continue
    const patch = patchByTarget.get(row.id)
    summaries.set(
      row.id,
      customizationSummaryForResolvedSystemRow({
        participantId,
        seedRecord: seedById.get(row.id) ?? record,
        row: record,
        patch,
      }),
    )
  }

  for (const failure of input.overlayFailures) {
    summaries.set(
      failure.targetId,
      customizationSummaryForOverlayFailure(patchByTarget.get(failure.targetId)),
    )
  }

  return summaries
}
