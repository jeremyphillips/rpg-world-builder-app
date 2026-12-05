import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../../lib/add-custom-refinement-issue'
import { completeAreaGeometry } from '../../../../primitives/area-geometry'
import type { ResolutionEffect } from '../envelope/schema'

import {
  requireSaveMechanicalDescriptor,
  type SaveMechanicalDescriptorNamespace,
} from './save-mechanical-descriptor'

const AREA_FROM_SELF_SELECTION_MESSAGE =
  'Saving throw actions select an area from self or creatures in reach or at a distance.'

const CREATURE_SAVE_EFFECT_DISPOSITIONS = {
  damage: 'allowed',
  healing: 'excluded',
  'temporary-hit-points': 'excluded',
} as const satisfies Record<ResolutionEffect['kind'], 'allowed' | 'excluded'>

type SaveHostResolutionLike = {
  method?: { kind: string }
  selectionMode: string
  target?: { kind: string; proximity: { kind: string } }
  areaOfEffect?: unknown
  effects: readonly Pick<ResolutionEffect, 'kind'>[]
}

/** Publish-only host targeting and effect capability from the registered descriptor. */
export function refineSaveHostConstraints(
  input: {
    namespace: SaveMechanicalDescriptorNamespace
    definitionId: string
    familyId?: string
    resolution: SaveHostResolutionLike
  },
  ctx: z.RefinementCtx,
  pathPrefix: (string | number)[],
): void {
  const descriptor = requireSaveMechanicalDescriptor({
    namespace: input.namespace,
    definitionId: input.definitionId,
    familyId: input.familyId,
  })
  const resolution = input.resolution
  const issuePath = (suffix: (string | number)[]) => [...pathPrefix, ...suffix]

  if (descriptor.targeting === 'area-from-self') {
    if (resolution.target !== undefined) {
      addCustomRefinementIssue(ctx, 'Area-from-self saves cannot select a creature target.', [
        ...issuePath(['target']),
      ])
    }
    if (resolution.selectionMode !== 'self' || !completeAreaGeometry(resolution.areaOfEffect)) {
      addCustomRefinementIssue(ctx, AREA_FROM_SELF_SELECTION_MESSAGE, [
        ...issuePath(['selectionMode']),
      ])
    }
  } else {
    const creatureInReach =
      resolution.selectionMode === 'targets' &&
      resolution.target?.kind === 'creature' &&
      (resolution.target.proximity.kind === 'reach' ||
        resolution.target.proximity.kind === 'distance')
    const areaFromSelf = resolution.selectionMode === 'self' && Boolean(resolution.areaOfEffect)
    if (!creatureInReach && !areaFromSelf) {
      addCustomRefinementIssue(ctx, AREA_FROM_SELF_SELECTION_MESSAGE, [
        ...issuePath(['selectionMode']),
      ])
    }
  }

  if (descriptor.effects === 'damage-only') {
    resolution.effects.forEach((effect, effectIndex) => {
      if (CREATURE_SAVE_EFFECT_DISPOSITIONS[effect.kind] === 'allowed') return
      addCustomRefinementIssue(ctx, 'Saving throw actions can only deal damage.', [
        ...issuePath(['effects', effectIndex, 'kind']),
      ])
    })
  }
}
