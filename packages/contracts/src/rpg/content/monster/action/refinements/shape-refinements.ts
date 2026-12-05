import { type z } from 'zod'

import { addCustomRefinementIssue } from '../../../../../lib/add-custom-refinement-issue'
import { monsterActionAuthoring } from '../authoring/action-authoring'
import { refineActionIdentityFields } from './action-identity-refinements'
import type { MonsterAction, MonsterActionDraft } from '../schemas/actions-schema'
import type { MonsterBonusAction, MonsterBonusActionDraft } from '../schemas/bonus-schema'
import type {
  MonsterLegendaryAction,
  MonsterLegendaryActionDraft,
} from '../schemas/legendary-schema'
import type { MonsterReaction, MonsterReactionDraft } from '../schemas/reaction-schema'
import { refineSaveHostConstraints } from '../../../lib/resolution/envelope-save/save-host-constraints'
import { monsterRichTextIsEmpty, SPECIAL_ACTION_RULES_TEXT_MESSAGE } from './save-refinements'

function refineNaturalWeaponShape(
  action: Extract<MonsterAction | MonsterReaction, { kind: 'natural-weapon' }>,
  ctx: z.RefinementCtx,
  path: (string | number)[],
): void {
  if (action.mode === 'ranged' && !action.range) {
    addCustomRefinementIssue(ctx, 'Ranged natural weapons require range.', [...path, 'range'])
  }
  if (action.mode === 'ranged' && action.reach !== undefined) {
    addCustomRefinementIssue(ctx, 'Reach is only allowed on melee natural weapons.', [
      ...path,
      'reach',
    ])
  }
}

function refineAuthoredAttackShape(
  action: Extract<MonsterAction | MonsterReaction, { kind: 'attack' }>,
  ctx: z.RefinementCtx,
  path: (string | number)[],
): void {
  if (!action.modes) return
  if (new Set(action.modes).size !== action.modes.length) {
    addCustomRefinementIssue(ctx, 'Attack modes must be unique.', [...path, 'modes'])
  }
  if (action.modes.includes('ranged') && !action.range) {
    addCustomRefinementIssue(ctx, 'Ranged attacks require range.', [...path, 'range'])
  }
  if (!action.modes.includes('melee') && action.reach !== undefined) {
    addCustomRefinementIssue(ctx, 'Reach is only allowed when the attack is melee.', [
      ...path,
      'reach',
    ])
  }
}

function refineAuthoredActionName(
  action:
    | MonsterAction
    | MonsterBonusAction
    | MonsterReaction
    | MonsterLegendaryAction
    | MonsterActionDraft
    | MonsterBonusActionDraft
    | MonsterReactionDraft
    | MonsterLegendaryActionDraft,
  ctx: z.RefinementCtx,
  path: (string | number)[],
): void {
  if (action.kind === 'action-reference') return
  if (monsterActionAuthoring(action).name === 'authored' && !action.name?.trim()) {
    addCustomRefinementIssue(ctx, 'Name is required.', [...path, 'name'])
  }
}

function refineSpecialRulesText(
  action:
    | MonsterAction
    | MonsterBonusAction
    | MonsterReaction
    | MonsterLegendaryAction
    | MonsterActionDraft
    | MonsterBonusActionDraft
    | MonsterReactionDraft
    | MonsterLegendaryActionDraft,
  ctx: z.RefinementCtx,
  path: (string | number)[],
): void {
  if (action.kind !== 'custom') return
  const text = typeof action.description === 'string' ? action.description : ''
  if (text.length === 0 || monsterRichTextIsEmpty(text)) {
    addCustomRefinementIssue(ctx, SPECIAL_ACTION_RULES_TEXT_MESSAGE, [...path, 'description'])
  }
}

export function refineMonsterActionShape(
  action: MonsterAction | MonsterBonusAction | MonsterReaction | MonsterLegendaryAction,
  ctx: z.RefinementCtx,
  path: (string | number)[],
): void {
  const validIdentity = refineActionIdentityFields(action, ctx, path)
  refineAuthoredActionName(action, ctx, path)
  refineSpecialRulesText(action, ctx, path)
  if (action.kind === 'natural-weapon') refineNaturalWeaponShape(action, ctx, path)
  if (action.kind === 'attack') refineAuthoredAttackShape(action, ctx, path)
  if (validIdentity && action.kind === 'save' && action.resolution) {
    refineSaveHostConstraints(
      {
        namespace: 'monster-action',
        definitionId: 'save',
        familyId: action.familyId,
        resolution: action.resolution,
      },
      ctx,
      [...path, 'resolution'],
    )
  }
}
