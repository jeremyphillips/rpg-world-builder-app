import type { CatalogLayer, ContentValidationIntent, ObjectDelta } from '@rpg/contracts'

import { evaluateContentFormDocumentForWire } from '../validation/content-form-wire-evaluate.lib'
import type { AnyContentFormDef, ContentFormCtx } from '../registry/content-form-registry'
import { buildSystemOverlayIntentFromForms } from '../registry/build-system-overlay-intent'

export function systemOverlayIntentHasSignal(intent: ObjectDelta): boolean {
  if (intent.set && Object.keys(intent.set).length > 0) {
    return true
  }
  if (intent.clear && intent.clear.length > 0) {
    return true
  }
  if (intent.collections && Object.keys(intent.collections).length > 0) {
    return true
  }
  return false
}

export function resolveOverlayBaselineDrift(input: {
  def: AnyContentFormDef
  catalogLayer: CatalogLayer
  layoutCtx: ContentFormCtx
  validationIntent: ContentValidationIntent
  overlayBaseline: Record<string, unknown> | null
  catalogSeed?: Record<string, unknown>
  formValues: Record<string, unknown>
}): boolean {
  const { def, catalogLayer, overlayBaseline, catalogSeed } = input
  if (
    catalogLayer !== 'system' ||
    !def.normalizeOverlayBody ||
    !def.overlayParticipantId ||
    !overlayBaseline ||
    !catalogSeed
  ) {
    return false
  }

  const parsed = evaluateContentFormDocumentForWire(
    def,
    input.formValues,
    input.layoutCtx,
    input.validationIntent,
  )
  const draft = def.normalizeOverlayBody(parsed as never, input.layoutCtx, input.validationIntent)
  const intent = buildSystemOverlayIntentFromForms({
    participantId: def.overlayParticipantId,
    catalogSeed,
    baseline: overlayBaseline,
    draft,
    validationIntent: input.validationIntent,
  })
  return systemOverlayIntentHasSignal(intent)
}
