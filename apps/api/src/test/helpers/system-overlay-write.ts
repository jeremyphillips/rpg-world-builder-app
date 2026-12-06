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
  patch: Record<string, unknown>
}>

export function overlayUpdateFromBodies(args: {
  participantId: SystemOverlayParticipantId
  catalogSeed: Record<string, unknown>
  baseline: Record<string, unknown>
  draft: Record<string, unknown>
  validationIntent?: ContentValidationIntent
  expectedOverlayRevision?: number
}) {
  const intent = buildSystemOverlayIntent({
    policy: overlayPolicyForParticipant(args.participantId, args.validationIntent ?? 'publish'),
    catalogSeed: args.catalogSeed,
    baseline: args.baseline,
    draft: args.draft,
  })
  return {
    systemOverlayIntent: intent,
    expectedOverlayRevision: args.expectedOverlayRevision ?? 0,
  }
}

export function overlayNameOnlyUpdate(args: {
  participantId: SystemOverlayParticipantId
  catalogSeed: Record<string, unknown>
  baseline: Record<string, unknown>
  name: string
  expectedOverlayRevision?: number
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
  await args.patchModel.create({
    campaignId: args.campaignId,
    targetId: args.targetId,
    patch: reconciled.stored,
  })
  return reconciled.stored
}

/** Request body for HTTP PATCH of a system catalog row (overlay intent envelope). */
export type HttpOverlayPatchBody = ReturnType<typeof overlayUpdateFromBodies>
