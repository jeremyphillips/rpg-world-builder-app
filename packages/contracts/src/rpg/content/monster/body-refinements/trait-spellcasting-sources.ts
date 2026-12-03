import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import { findSpellCastingSource } from '../spellcasting/spell-casting-source'
import type { MonsterBody } from '../body'

type TraitSpellcastingDcSourcePath = {
  dcSource: unknown
  pathSuffix: (string | number)[]
}

function traitSpellcastingDcSourcePaths(
  trait: Record<string, unknown>,
): TraitSpellcastingDcSourcePath[] {
  const paths: TraitSpellcastingDcSourcePath[] = []

  if (trait.kind === 'save' && trait.resolution && typeof trait.resolution === 'object') {
    const resolution = trait.resolution as { method?: { kind?: string; dcSource?: unknown } }
    const method = resolution.method
    if (method?.kind === 'saving-throw' && method.dcSource) {
      paths.push({
        dcSource: method.dcSource,
        pathSuffix: ['resolution', 'method', 'dcSource'],
      })
    }
  }

  const presetMethod = trait.method
  if (presetMethod && typeof presetMethod === 'object') {
    const method = presetMethod as { kind?: string; dcSource?: unknown }
    if (method.kind === 'saving-throw' && method.dcSource) {
      paths.push({
        dcSource: method.dcSource,
        pathSuffix: ['method', 'dcSource'],
      })
    }
  }

  return paths
}

export function refineTraitSpellcastingSources(
  body: MonsterBody,
  ctx: z.RefinementCtx,
  prefix: (string | number)[],
): void {
  body.traits.forEach((trait, index) => {
    for (const { dcSource, pathSuffix } of traitSpellcastingDcSourcePaths(
      trait as Record<string, unknown>,
    )) {
      if (!dcSource || typeof dcSource !== 'object') continue
      const source = dcSource as {
        kind?: string
        reference?: { kind?: string; entryId?: string }
      }
      if (source.kind !== 'ability' || source.reference?.kind !== 'shared') continue
      const entryId = source.reference.entryId
      if (!entryId || findSpellCastingSource(body, entryId)) continue
      addCustomRefinementIssue(
        ctx,
        'Shared spellcasting must use another spell entry that has its own ability.',
        [...prefix, 'traits', index, ...pathSuffix, 'reference', 'entryId'],
      )
    }
  })
}
