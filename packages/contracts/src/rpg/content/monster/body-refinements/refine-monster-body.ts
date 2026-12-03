import type { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../lib/add-custom-refinement-issue'
import {
  refineCreatureDamageDefenses,
  refineCreatureSenseRanges,
  refineCreatureTelepathyRange,
} from '../../creature'
import { refineMonsterSenseOccurrence } from '../../creature/traits/sense-occurrence'
import { refineMovementAlternativeOverlap } from '../../../vocab/movement-mode'
import { collectRepeatabilityViolations, refineMonsterSpellEntries } from '../action'
import { refineMonsterActionReferences } from '../action/references/action-reference-refinements'
import { refineMonsterFormAvailability } from '../forms/form-availability'
import { refineMonsterFormIdentity } from '../forms/forms'
import { refineMonsterLair } from '../lair/lair-refinements'
import {
  monsterActionSectionRows,
  type MonsterActionSectionBody,
} from '../sections/action-section-access'
import { MONSTER_ACTION_SECTIONS } from '../sections/action-sections'
import type { MonsterBody } from '../body'
import { refineExperiencePointsOverride } from './experience-points-override'
import { refineLegendaryActionPool } from './legendary-action-pool'
import { refineMonsterLegendaryResistanceTraits } from './legendary-resistance-traits'
import {
  refineMonsterProficiencies,
  refineUniqueIds,
  refineUniqueTraitPresets,
} from './proficiencies'
import { refinePublishedActionRows } from './published-action-rows'
import { refineShapeShiftForms } from './shape-shift-forms'
import { refineTraitSpellcastingSources } from './trait-spellcasting-sources'
import { refineWeaponEntryReferences } from './weapon-entry-references'

export function collectActionIds(body: MonsterActionSectionBody): string[] {
  return MONSTER_ACTION_SECTIONS.flatMap((section) =>
    monsterActionSectionRows(body, section).flatMap((action) => (action.id ? [action.id] : [])),
  )
}

export function refineMonsterBody(
  body: MonsterBody,
  ctx: z.RefinementCtx,
  prefix: (string | number)[] = [],
): void {
  const entryIds = body.equipment.map((entry) => entry.entryId)
  if (new Set(entryIds).size !== entryIds.length) {
    addCustomRefinementIssue(ctx, 'Equipment entry ids must be unique.', [...prefix, 'equipment'])
  }

  refineUniqueIds(
    body.traits.map((trait) => trait.id),
    ctx,
    [...prefix, 'traits'],
    'Trait ids must be unique.',
  )
  refineUniqueTraitPresets(body.traits, ctx, [...prefix, 'traits'])

  const actionIds = collectActionIds(body)
  if (new Set(actionIds).size !== actionIds.length) {
    addCustomRefinementIssue(ctx, 'Action ids must be unique across all sections.', [
      ...prefix,
      'actions',
    ])
  }

  refinePublishedActionRows(body, ctx, prefix)
  refineMonsterSpellEntries(body, ctx, prefix, { published: true })
  refineTraitSpellcastingSources(body, ctx, prefix)

  refineWeaponEntryReferences(body, ctx, prefix, { requirePresent: true })
  for (const violation of collectRepeatabilityViolations(body, prefix)) {
    addCustomRefinementIssue(ctx, violation.message, violation.path)
  }
  refineMonsterActionReferences(body, ctx, prefix, { published: true })
  refineLegendaryActionPool(body, ctx, prefix)
  refineCreatureDamageDefenses(body.defenses, ctx, [...prefix, 'defenses'])
  refineMonsterSenseOccurrence(body.senses, ctx, [...prefix, 'senses'])
  refineCreatureSenseRanges(body.senses, ctx, [...prefix, 'senses'])
  refineCreatureTelepathyRange(body.communication.telepathy, ctx, [
    ...prefix,
    'communication',
    'telepathy',
  ])
  refineMonsterProficiencies(body.proficiencies, ctx, prefix)
  if (body.forms) {
    refineMonsterFormIdentity(body.forms, ctx, prefix, {
      published: true,
      creatureName: body.name,
    })
  }
  refineShapeShiftForms(body, ctx, prefix)
  refineMonsterFormAvailability(body, ctx, prefix)
  refineExperiencePointsOverride(body, ctx, prefix)
  refineMonsterLair(body, ctx, prefix)
  refineMonsterLegendaryResistanceTraits(body.traits, ctx, prefix)
  refineMovementAlternativeOverlap(body, ctx, prefix)
}
