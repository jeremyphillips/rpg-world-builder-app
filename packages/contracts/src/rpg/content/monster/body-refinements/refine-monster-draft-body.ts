import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import { refineMonsterSenseOccurrence } from '../../creature/traits/sense-occurrence'
import { refineMovementAlternativeOverlap } from '../../../vocab/movement-mode'
import { refineMonsterSpellEntries } from '../action'
import { refineMonsterActionReferences } from '../action/references/action-reference-refinements'
import { refineMonsterFormIdentity } from '../forms/forms'
import type { MonsterActionSectionBody } from '../sections/action-section-access'
import type { MonsterBodyDraft } from '../body'
import { collectActionIds } from './refine-monster-body'
import { refineUniqueIds, refineUniqueTraitPresets } from './proficiencies'
import { refineWeaponEntryReferences } from './weapon-entry-references'

function refineMonsterDraftIds(
  body: MonsterBodyDraft,
  ctx: z.RefinementCtx,
  prefix: (string | number)[],
): void {
  const equipment = body.equipment ?? []
  const entryIds = equipment.map((entry) => entry.entryId)
  if (new Set(entryIds).size !== entryIds.length) {
    addCustomRefinementIssue(ctx, 'Equipment entry ids must be unique.', [...prefix, 'equipment'])
  }

  refineUniqueIds(
    (body.traits ?? []).map((trait) => trait.id),
    ctx,
    [...prefix, 'traits'],
    'Trait ids must be unique.',
  )
  refineUniqueTraitPresets(body.traits ?? [], ctx, [...prefix, 'traits'])

  const actionIds = collectActionIds({
    actions: body.actions ?? [],
    bonusActions: body.bonusActions ?? [],
    reactions: body.reactions ?? [],
    legendaryActions: body.legendaryActions,
  })
  if (new Set(actionIds).size !== actionIds.length) {
    addCustomRefinementIssue(ctx, 'Action ids must be unique across all sections.', [
      ...prefix,
      'actions',
    ])
  }
}

function draftActionSections(body: MonsterBodyDraft): MonsterActionSectionBody {
  return {
    actions: body.actions ?? [],
    bonusActions: body.bonusActions ?? [],
    reactions: body.reactions ?? [],
    legendaryActions: body.legendaryActions,
  }
}

export function refineMonsterDraftBody(
  body: MonsterBodyDraft,
  ctx: z.RefinementCtx,
  prefix: (string | number)[] = [],
): void {
  const sections = draftActionSections(body)
  refineMonsterDraftIds(body, ctx, prefix)
  refineMonsterSenseOccurrence(body.senses ?? [], ctx, [...prefix, 'senses'])
  refineMonsterSpellEntries(sections, ctx, prefix)
  refineWeaponEntryReferences({ equipment: body.equipment ?? [], ...sections }, ctx, prefix, {
    requirePresent: false,
  })
  refineMonsterActionReferences(sections, ctx, prefix, { published: false })
  if (body.forms) refineMonsterFormIdentity(body.forms, ctx, prefix, { creatureName: body.name })
  refineMovementAlternativeOverlap(body, ctx, prefix)
}
