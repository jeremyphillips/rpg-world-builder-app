import type { z } from 'zod'

import { publishAllowsIdentity } from '../../primitives/identity/resolved-display-name'
import { addCustomRefinementIssue } from '../../../lib/add-custom-refinement-issue'
import type { MechanicalDefinitionNamespace } from './mechanical-definition-registry'
import { getFlatRecognizedPreset, getPresetFamily } from './mechanical-definition-registry'
import { readRegisteredIdentity } from './read-registered-identity'

export type MechanicalIdentityCarrier = {
  familyId?: string
  recognizedPresetId?: string
}

/** Validates stored family / recognized-preset fields against the mechanical definition registry. */
export function refineMechanicalIdentityFields(
  namespace: MechanicalDefinitionNamespace,
  definitionId: string,
  carrier: MechanicalIdentityCarrier,
  ctx: z.RefinementCtx,
  path: (string | number)[],
): boolean {
  if (!definitionId) return true
  if (!carrier.familyId && !carrier.recognizedPresetId) return true

  const resolved = readRegisteredIdentity({ namespace, definitionId }, carrier)
  if (publishAllowsIdentity(resolved)) return true

  if (resolved.source === 'unresolved-family') {
    addCustomRefinementIssue(ctx, 'Unknown action family.', [...path, 'familyId'])
    return false
  }
  if (resolved.source !== 'unresolved-preset') return false

  if (carrier.familyId && carrier.recognizedPresetId) {
    const family = getPresetFamily(namespace, definitionId, carrier.familyId)
    if (family && !family.presets.some((row) => row.id === carrier.recognizedPresetId)) {
      addCustomRefinementIssue(ctx, 'Recognized preset does not belong to this family.', [
        ...path,
        'recognizedPresetId',
      ])
      return false
    }
  }
  if (
    !carrier.familyId &&
    carrier.recognizedPresetId &&
    !getFlatRecognizedPreset(namespace, definitionId, carrier.recognizedPresetId)
  ) {
    addCustomRefinementIssue(ctx, 'Recognized preset requires a family or flat registration.', [
      ...path,
      'recognizedPresetId',
    ])
    return false
  }
  addCustomRefinementIssue(ctx, 'Unknown recognized preset.', [...path, 'recognizedPresetId'])
  return false
}
