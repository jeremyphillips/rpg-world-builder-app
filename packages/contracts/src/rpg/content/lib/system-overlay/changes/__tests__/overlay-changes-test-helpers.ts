import { expect } from 'vitest'

import type { OverlayPolicyNode } from '../../policy'
import { buildSystemOverlayIntent } from '../../build-intent'
import type { ObjectDelta } from '../../intent'
import { applyStoredOverlay } from '../../apply'
import { reconcileOverlayUpdate } from '../../reconcile'
import type { StoredOverlay } from '../../stored'
import type { SystemOverlayParticipantId } from '../../participants'
import { overlayPolicyForParticipant } from '../../participant-policies'
import type { OverlayChangeEntry } from '../types'
import { resolveSystemOverlayChanges } from '../resolve'
import { createCollectingSink } from '../sinks'
import { walkOverlayChanges } from '../walk'

export function isEmptyIntent(delta: ObjectDelta): boolean {
  return (
    !delta.set &&
    !delta.clear &&
    !delta.restore &&
    (!delta.collections || Object.keys(delta.collections).length === 0)
  )
}

export function roundTripEffective(
  catalogSeed: Record<string, unknown>,
  draft: Record<string, unknown>,
  overlayPolicy: OverlayPolicyNode,
  baseline: Record<string, unknown> = catalogSeed,
): { effective: Record<string, unknown>; stored: StoredOverlay } {
  const intent = buildSystemOverlayIntent({
    policy: overlayPolicy,
    catalogSeed,
    baseline,
    draft,
  })
  const reconciled = reconcileOverlayUpdate(
    catalogSeed,
    { version: 1, revision: 0 },
    intent,
    overlayPolicy,
  )
  expect(reconciled.ok).toBe(true)
  if (!reconciled.ok) throw new Error('reconcile failed')
  const applied = applyStoredOverlay(catalogSeed, reconciled.result.stored, overlayPolicy)
  expect(applied.ok).toBe(true)
  if (!applied.ok) throw new Error('apply failed')
  return { effective: applied.result.body, stored: reconciled.result.stored }
}

export function walkEntries(
  seed: Record<string, unknown>,
  effective: Record<string, unknown>,
  policy: OverlayPolicyNode,
  touched: StoredOverlay | 'all',
): OverlayChangeEntry[] {
  const collected = createCollectingSink()
  walkOverlayChanges(seed, effective, policy, collected.sink, { touched })
  return collected.entries
}

export function resolveEntries(
  input: Parameters<typeof resolveSystemOverlayChanges>[0],
  touched?: StoredOverlay | 'all',
): OverlayChangeEntry[] {
  const resolved = resolveSystemOverlayChanges({ ...input, touched })
  expect(resolved.ok).toBe(true)
  if (!resolved.ok) throw new Error('resolve failed')
  return resolved.changeSet.entries
}

export function expectUniqueEntryKeys(entries: readonly OverlayChangeEntry[]): void {
  const keys = entries.map((entry) => entry.key)
  expect(new Set(keys).size).toBe(keys.length)
}

export function participantPolicy(participantId: SystemOverlayParticipantId): OverlayPolicyNode {
  return overlayPolicyForParticipant(participantId, 'publish')
}

export function representativeParticipantDraft(
  participantId: SystemOverlayParticipantId,
  seedBody: Record<string, unknown>,
): Record<string, unknown> {
  switch (participantId) {
    case 'monsters':
      return { ...seedBody, name: `${String(seedBody.name)} (custom)` }
    case 'classes':
      return {
        ...seedBody,
        features: (
          (seedBody.features as { id: string; name: string; kind: string; level: number }[]) ?? []
        ).map((feature, index) =>
          index === 0 ? { ...feature, name: `${feature.name} (custom)` } : feature,
        ),
      }
    case 'spells': {
      const resolution = seedBody.resolution as
        | { effects?: { id: string; kind: string }[] }
        | undefined
      if (!resolution?.effects?.[0]) {
        return { ...seedBody, name: `${String(seedBody.name)} (custom)` }
      }
      return {
        ...seedBody,
        resolution: {
          ...resolution,
          effects: resolution.effects.map((effect, index) =>
            index === 0 ? { ...effect, damageType: 'cold' } : effect,
          ),
        },
      }
    }
    case 'species':
      return {
        ...seedBody,
        traits: (
          (seedBody.traits as { id: string; name: string; kind: string; description?: string }[]) ??
          []
        ).map((trait, index) =>
          index === 0 ? { ...trait, name: `${trait.name} (custom)` } : trait,
        ),
      }
    case 'subclasses':
      return { ...seedBody, name: `${String(seedBody.name)} (custom)` }
    case 'equipment':
      return { ...seedBody, name: `${String(seedBody.name)} (custom)` }
    case 'feats':
      return {
        ...seedBody,
        prerequisite: {
          kind: 'all',
          requirements: [{ kind: 'minLevel', level: 5 }],
        },
      }
    case 'skill-proficiencies':
      return { ...seedBody, name: `${String(seedBody.name)} (custom)` }
    default:
      return { ...seedBody, name: `${String(seedBody.name)} (custom)` }
  }
}
