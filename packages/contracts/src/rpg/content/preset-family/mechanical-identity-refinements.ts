import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../lib/add-custom-refinement-issue'
import { publishAllowsIdentity } from '../naming/resolve-definition-display-name'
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
): void {
  if (!definitionId) return
  if (!carrier.familyId && !carrier.recognizedPresetId) return

  const resolved = readRegisteredIdentity({ namespace, definitionId }, carrier)
  if (publishAllowsIdentity(resolved.identityStatus)) return

  const { status } = resolved.identityStatus
  if (status === 'unresolved-family') {
    addCustomRefinementIssue(ctx, 'Unknown action family.', [...path, 'familyId'])
    return
  }
  if (status !== 'unresolved-preset') return

  if (carrier.familyId && carrier.recognizedPresetId) {
    const family = getPresetFamily(namespace, definitionId, carrier.familyId)
    if (family && !family.presets.some((row) => row.id === carrier.recognizedPresetId)) {
      addCustomRefinementIssue(ctx, 'Recognized preset does not belong to this family.', [
        ...path,
        'recognizedPresetId',
      ])
      return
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
    return
  }
  addCustomRefinementIssue(ctx, 'Unknown recognized preset.', [...path, 'recognizedPresetId'])
}
