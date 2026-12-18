import { randomUUID } from 'node:crypto'
import type { Model } from 'mongoose'

import {
  buildSystemOverlayIntent,
  overlayPolicyForParticipant,
  type ContentValidationIntent,
  type SystemOverlayParticipantId,
} from '@rpg/contracts'

import { reconcileSystemOverlayWrite } from '../../features/content/lib/resolve-system-overlay.lib'

type PatchModel = Model<{
  campaignId: string
  targetId: string
  generation: string
  patch: Record<string, unknown>
}>

export function overlayPatchGeneration(): string {
  return randomUUID()
}

export function overlayVersionOf(record: Record<string, unknown>): string | null {
  const version = record.overlayVersion
  return typeof version === 'string' && version.length > 0 ? version : null
}

export function overlayUpdateFromBodies(args: {
  participantId: SystemOverlayParticipantId
  catalogSeed: Record<string, unknown>
  baseline: Record<string, unknown>
  draft: Record<string, unknown>
  validationIntent?: ContentValidationIntent
  expectedOverlayVersion?: string | null
}) {
  const intent = buildSystemOverlayIntent({
    policy: overlayPolicyForParticipant(args.participantId, args.validationIntent ?? 'publish'),
    catalogSeed: args.catalogSeed,
    baseline: args.baseline,
    draft: args.draft,
  })
  return {
    systemOverlayIntent: intent,
    expectedOverlayVersion: args.expectedOverlayVersion ?? null,
  }
}

export function overlayNameOnlyUpdate(args: {
  participantId: SystemOverlayParticipantId
  catalogSeed: Record<string, unknown>
  baseline: Record<string, unknown>
  name: string
  expectedOverlayVersion?: string | null
}) {
  return overlayUpdateFromBodies({
    ...args,
    draft: { ...args.baseline, name: args.name },
  })
}

/** Persist a versioned StoredOverlay v1 patch document (read-path / catalog tests). */
export async function seedStoredOverlayOnPatchModel(args: {
  patchModel: PatchModel
  campaignId: string
  targetId: string
  participantId: SystemOverlayParticipantId
  catalogSeed: Record<string, unknown>
  baseline: Record<string, unknown>
  draft: Record<string, unknown>
  validationIntent?: ContentValidationIntent
  generation?: string
}) {
  const policy = overlayPolicyForParticipant(args.participantId, args.validationIntent ?? 'publish')
  const intent = buildSystemOverlayIntent({
    policy,
    catalogSeed: args.catalogSeed,
    baseline: args.baseline,
    draft: args.draft,
  })
  const reconciled = reconcileSystemOverlayWrite({
    seedBody: args.catalogSeed,
    storedInput: null,
    intent,
    policy,
    currentRevision: 0,
  })
  const generation = args.generation ?? overlayPatchGeneration()
  await args.patchModel.create({
    campaignId: args.campaignId,
    targetId: args.targetId,
    generation,
    patch: reconciled.stored,
  })
  return reconciled.stored
}

/** Request body for HTTP PATCH of a system catalog row (overlay intent envelope). */
export type HttpOverlayPatchBody = ReturnType<typeof overlayUpdateFromBodies>
