import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import {
  getFlatRecognizedPreset,
  getPresetFamily,
} from '../../preset-family/preset-family-registry'

type IdentityCarrier = {
  kind?: string
  familyId?: string
  recognizedPresetId?: string
}

export function refineActionIdentityFields(
  action: IdentityCarrier,
  ctx: z.RefinementCtx,
  path: (string | number)[],
): void {
  if (!action.kind) return
  const definitionId = action.kind
  if (action.familyId && !getPresetFamily(definitionId, action.familyId)) {
    addCustomRefinementIssue(ctx, 'Unknown action family.', [...path, 'familyId'])
  }
  if (action.recognizedPresetId) {
    const family = action.familyId ? getPresetFamily(definitionId, action.familyId) : undefined
    const inFamily = family?.presets.some((row) => row.id === action.recognizedPresetId)
    const flat = getFlatRecognizedPreset(definitionId, action.recognizedPresetId)
    if (!inFamily && !flat) {
      addCustomRefinementIssue(ctx, 'Unknown recognized preset.', [...path, 'recognizedPresetId'])
    }
    if (!action.familyId && !flat) {
      addCustomRefinementIssue(ctx, 'Recognized preset requires a family or flat registration.', [
        ...path,
        'recognizedPresetId',
      ])
    }
    if (action.familyId && family && !inFamily) {
      addCustomRefinementIssue(ctx, 'Recognized preset does not belong to this family.', [
        ...path,
        'recognizedPresetId',
      ])
    }
  }
}
