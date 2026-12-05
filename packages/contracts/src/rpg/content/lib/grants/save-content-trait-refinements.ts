import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import { type savingThrowResolutionSchema } from '../resolution/envelope/schema'
import { refineSaveHostConstraints } from '../resolution/envelope-save/save-host-constraints'

type SaveTraitLike = {
  kind: 'save'
  resolution: z.infer<typeof savingThrowResolutionSchema>
}

export const HERITAGE_SAVE_TRAIT_REJECTED_MESSAGE =
  'Heritage options cannot use saving throw traits.'
export const SPECIES_SAVE_DC_REFERENCE_MESSAGE =
  'Species save traits support fixed DC or ability references only.'

type SaveTraitHost = 'species' | 'monster'

function dcSourceReferenceKind(value: unknown): string | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const dcSource = value as Record<string, unknown>
  if (dcSource.kind !== 'ability' || !dcSource.reference) return undefined
  if (typeof dcSource.reference !== 'object' || dcSource.reference === null) return undefined
  const reference = dcSource.reference as Record<string, unknown>
  return typeof reference.kind === 'string' ? reference.kind : undefined
}

function refineSpeciesSaveTraitDcSource(trait: SaveTraitLike, ctx: z.RefinementCtx): void {
  const method = trait.resolution.method
  if (method.kind !== 'saving-throw') return
  const referenceKind = dcSourceReferenceKind(method.dcSource)
  if (referenceKind === 'shared' || referenceKind === 'caster') {
    addCustomRefinementIssue(ctx, SPECIES_SAVE_DC_REFERENCE_MESSAGE, [
      'resolution',
      'method',
      'dcSource',
      'reference',
      'kind',
    ])
  }
}

/** Publish-time constraints for structured save traits. */
export function refineContentTraitSave(
  trait: SaveTraitLike,
  ctx: z.RefinementCtx,
  input: { host: SaveTraitHost; pathPrefix?: (string | number)[] },
): void {
  const pathPrefix = input.pathPrefix ?? []
  refineSaveHostConstraints(
    {
      namespace: 'creature-trait',
      definitionId: 'save',
      resolution: trait.resolution,
    },
    ctx,
    [...pathPrefix, 'resolution'],
  )
  if (input.host === 'species') {
    refineSpeciesSaveTraitDcSource(trait, ctx)
  }
}

export function refineHeritageOptionsRejectSave(
  options: ReadonlyArray<{ kind?: string }>,
  ctx: z.RefinementCtx,
  pathPrefix: (string | number)[],
): void {
  options.forEach((option, index) => {
    if (option.kind === 'save') {
      addCustomRefinementIssue(ctx, HERITAGE_SAVE_TRAIT_REJECTED_MESSAGE, [
        ...pathPrefix,
        index,
        'kind',
      ])
    }
  })
}
