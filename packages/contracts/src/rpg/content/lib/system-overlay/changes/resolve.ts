import type { OverlayReadDiagnostics } from '../overlay-failures'
import { overlayPolicyForParticipant } from '../participant-policies'
import type { SystemOverlayParticipantId } from '../participants'
import type { StoredOverlay } from '../stored'
import { createCollectingSink, createCountingSink } from './sinks'
import { buildCustomizationSummary, hasOverlayReadDiagnostics } from './summarize'
import type { ContentCustomizationSummary, OverlayChangeSet, WalkTouchedOption } from './types'
import { buildOverlayChangeSetIdentityContext } from './identity-context'
import { walkOverlayChanges } from './walk'

export function storedOverlayHasPatch(stored: StoredOverlay | null | undefined): boolean {
  if (!stored) return false
  if (stored.set && Object.keys(stored.set).length > 0) return true
  if ((stored.clear?.length ?? 0) > 0) return true
  if ((stored.restore?.length ?? 0) > 0) return true
  if (stored.collections && Object.keys(stored.collections).length > 0) return true
  return false
}

export type ResolveSystemOverlayChangesInput = {
  participantId: SystemOverlayParticipantId
  seed: Record<string, unknown>
  effective: Record<string, unknown>
  stored: StoredOverlay | null
  diagnostics: OverlayReadDiagnostics
  touched?: WalkTouchedOption['touched']
}

export type ResolveSystemOverlayChangesResult =
  | { ok: true; changeSet: OverlayChangeSet; summary: ContentCustomizationSummary }
  | { ok: false; summary: ContentCustomizationSummary }

function storedPatchPresence(stored: StoredOverlay | null): 'none' | 'present' {
  return storedOverlayHasPatch(stored) ? 'present' : 'none'
}

function runWalk(
  input: ResolveSystemOverlayChangesInput,
  sink: ReturnType<typeof createCollectingSink>['sink'],
): boolean {
  const policy = overlayPolicyForParticipant(input.participantId, 'publish')
  const touched = input.touched ?? input.stored ?? 'all'
  try {
    walkOverlayChanges(input.seed, input.effective, policy, sink, { touched })
    return true
  } catch {
    return false
  }
}

export function resolveSystemOverlayChanges(
  input: ResolveSystemOverlayChangesInput,
): ResolveSystemOverlayChangesResult {
  const storedPatch = storedPatchPresence(input.stored)
  const { sink, entries } = createCollectingSink()
  const walked = runWalk(input, sink)
  if (!walked) {
    return {
      ok: false,
      summary: buildCustomizationSummary({
        entries: [],
        diagnostics: input.diagnostics,
        storedPatch,
        unresolved: true,
      }),
    }
  }
  const changeSet: OverlayChangeSet = {
    entries,
    diagnostics: input.diagnostics,
    identityContext: buildOverlayChangeSetIdentityContext({
      participantId: input.participantId,
      seed: input.seed,
      effective: input.effective,
      entries,
    }),
  }
  return {
    ok: true,
    changeSet,
    summary: buildCustomizationSummary({
      entries,
      diagnostics: input.diagnostics,
      storedPatch,
    }),
  }
}

export function resolveSystemOverlayChangeSummary(
  input: ResolveSystemOverlayChangesInput,
): ContentCustomizationSummary {
  const storedPatch = storedPatchPresence(input.stored)
  const { sink, counts } = createCountingSink()
  const walked = runWalk(input, sink)
  if (!walked) {
    return buildCustomizationSummary({
      entries: [],
      diagnostics: input.diagnostics,
      storedPatch,
      unresolved: true,
    })
  }
  const resolvedCounts = counts()
  return {
    state: resolvedCounts.totalCount > 0 ? 'modified' : 'unmodified',
    storedPatch,
    hasDiagnostics: hasOverlayReadDiagnostics(input.diagnostics),
    counts: resolvedCounts,
    overlayVersion: null,
  }
}
