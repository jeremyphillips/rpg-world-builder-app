import type { OverlayApplyFailure, SystemOverlayParticipantId } from '@rpg/contracts'
import {
  applyStoredOverlay,
  buildSystemOverlayIntent,
  overlayPolicyForParticipant,
  reconcileOverlayUpdate,
  resolveSystemOverlayChanges,
} from '@rpg/contracts'

const EMPTY_DIAGNOSTICS = { identityConflicts: [], orphanedSeedOverrides: [] } as const

function formatOverlayFailure(failure: OverlayApplyFailure): string {
  if (failure.code === 'overlay-validation') return failure.issues.join('; ')
  return failure.code
}

export function resolvePilotOverlayChanges(args: {
  participantId: SystemOverlayParticipantId
  catalogSeed: Record<string, unknown>
  baseline?: Record<string, unknown>
  draft: Record<string, unknown>
}) {
  const baseline = args.baseline ?? args.catalogSeed
  const policy = overlayPolicyForParticipant(args.participantId, 'publish')
  const intent = buildSystemOverlayIntent({
    policy,
    catalogSeed: args.catalogSeed,
    baseline,
    draft: args.draft,
  })
  const reconciled = reconcileOverlayUpdate(
    args.catalogSeed,
    { version: 1, revision: 0 },
    intent,
    policy,
  )
  if (!reconciled.ok) {
    throw new Error(`reconcile failed: ${formatOverlayFailure(reconciled.failure)}`)
  }
  const applied = applyStoredOverlay(args.catalogSeed, reconciled.result.stored, policy)
  if (!applied.ok) {
    throw new Error(`apply failed: ${formatOverlayFailure(applied.failure)}`)
  }
  const resolved = resolveSystemOverlayChanges({
    participantId: args.participantId,
    seed: args.catalogSeed,
    effective: applied.result.body,
    stored: reconciled.result.stored,
    diagnostics: EMPTY_DIAGNOSTICS,
  })
  if (!resolved.ok) {
    throw new Error('resolveSystemOverlayChanges returned unresolved')
  }
  return resolved
}
