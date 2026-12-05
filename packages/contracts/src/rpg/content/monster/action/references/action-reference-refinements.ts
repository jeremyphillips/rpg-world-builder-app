import { type z } from 'zod'

import { addCustomRefinementIssue } from '../../../../../lib/add-custom-refinement-issue'
import {
  monsterActionSectionRowPath,
  monsterActionSectionRows,
  type MonsterActionSectionBody,
} from '../../sections/action-section-access'
import { MONSTER_ACTION_SECTIONS } from '../../sections/action-sections'
import { refinePublishedMultiattack } from '../multiattack/multiattack-refinements'
import {
  ACTION_REFERENCE_CHOOSE_FROM_ACTIONS,
  ACTION_REFERENCE_DUPLICATE_MESSAGE,
  actionReferenceInvalidKindMessage,
  CHOOSE_ATTACK_FROM_ACTIONS,
  LEGENDARY_REFERENCE_ATTACK_CHOICE_MESSAGE,
} from './reference-messages'

const MULTIATTACK_ATTACK_KINDS = new Set(['weapon', 'natural-weapon', 'attack'])
const LEGENDARY_REFERENCE_KINDS = new Set(['weapon', 'natural-weapon', 'attack', 'save', 'custom'])

type ActionReferenceRow = {
  id?: string
  kind: string
  steps?: readonly { actionIds?: readonly string[] }[]
  actionIds?: readonly string[]
  followUpActionId?: string
  trigger?: { text?: string }
}

type ReferenceIdMessages = {
  self?: string
  duplicate: string
  missing: string
  invalidKind: string
}

function refineReferencedIdList(
  ownerId: string | undefined,
  actionIds: readonly string[],
  actionsById: ReadonlyMap<string, { kind: string }>,
  ctx: z.RefinementCtx,
  idPath: (idIndex: number) => (string | number)[],
  allowedKinds: ReadonlySet<string>,
  messages: ReferenceIdMessages,
  seen: Set<string>,
): void {
  const listSeen = new Set<string>()
  actionIds.forEach((id, idIndex) => {
    const path = idPath(idIndex)
    if (messages.self && id === ownerId) {
      addCustomRefinementIssue(ctx, messages.self, path)
    }
    if (listSeen.has(id) || seen.has(id)) {
      addCustomRefinementIssue(ctx, messages.duplicate, path)
    }
    listSeen.add(id)
    seen.add(id)
    const target = actionsById.get(id)
    if (!target) {
      addCustomRefinementIssue(ctx, messages.missing, path)
      return
    }
    if (!allowedKinds.has(target.kind)) {
      addCustomRefinementIssue(ctx, messages.invalidKind, path)
    }
  })
}

function refineOneActionReference(
  action: ActionReferenceRow,
  section: string,
  path: (string | number)[],
  actionsById: ReadonlyMap<string, { kind: string }>,
  bonusById: ReadonlyMap<string, { kind: string }>,
  ctx: z.RefinementCtx,
  options: { published: boolean },
): void {
  if (action.kind === 'multiattack') {
    refineMultiattackRow(action, section, path, actionsById, bonusById, ctx, options)
    return
  }
  if (action.kind === 'parry') {
    refineParryFollowUp(action, path, actionsById, ctx, options.published)
    return
  }
  if (action.kind === 'action-reference' && section === 'reactions') {
    refineReactionActionReference(action, path, actionsById, ctx, options.published)
    return
  }
  if (action.kind !== 'action-reference' || section !== 'legendaryActions') return
  refineLegendaryActionReference(action, path, actionsById, ctx)
}

function refineMultiattackRow(
  action: ActionReferenceRow,
  section: string,
  path: (string | number)[],
  actionsById: ReadonlyMap<string, { kind: string }>,
  bonusById: ReadonlyMap<string, { kind: string }>,
  ctx: z.RefinementCtx,
  options: { published: boolean },
): void {
  if (!options.published) return
  refinePublishedMultiattack(
    action as Parameters<typeof refinePublishedMultiattack>[0],
    section,
    path,
    actionsById as ReadonlyMap<
      string,
      { id?: string; kind?: string; spells?: readonly { spellId?: string }[] }
    >,
    bonusById as ReadonlyMap<string, { id?: string; kind?: string }>,
    ctx,
  )
}

function refineParryFollowUp(
  action: ActionReferenceRow,
  path: (string | number)[],
  actionsById: ReadonlyMap<string, { kind: string }>,
  ctx: z.RefinementCtx,
  published: boolean,
): void {
  if (!published || !action.followUpActionId) return
  refineReferencedIdList(
    action.id,
    [action.followUpActionId],
    actionsById,
    ctx,
    () => [...path, 'followUpActionId'],
    MULTIATTACK_ATTACK_KINDS,
    {
      duplicate: CHOOSE_ATTACK_FROM_ACTIONS,
      missing: CHOOSE_ATTACK_FROM_ACTIONS,
      invalidKind: CHOOSE_ATTACK_FROM_ACTIONS,
    },
    new Set(),
  )
}

const ACTION_REFERENCE_MESSAGES = {
  duplicate: ACTION_REFERENCE_DUPLICATE_MESSAGE,
  missing: ACTION_REFERENCE_CHOOSE_FROM_ACTIONS,
} as const

function refineReactionActionReference(
  action: ActionReferenceRow,
  path: (string | number)[],
  actionsById: ReadonlyMap<string, { kind: string }>,
  ctx: z.RefinementCtx,
  published: boolean,
): void {
  if (!published) return
  refineReferencedIdList(
    action.id,
    Array.isArray(action.actionIds) ? action.actionIds : [],
    actionsById,
    ctx,
    (idIndex) => [...path, 'actionIds', idIndex],
    LEGENDARY_REFERENCE_KINDS,
    {
      ...ACTION_REFERENCE_MESSAGES,
      invalidKind: actionReferenceInvalidKindMessage('reaction'),
    },
    new Set(),
  )
}

function refineLegendaryActionReference(
  action: ActionReferenceRow,
  path: (string | number)[],
  actionsById: ReadonlyMap<string, { kind: string }>,
  ctx: z.RefinementCtx,
): void {
  const actionIds = Array.isArray(action.actionIds) ? action.actionIds : []
  refineReferencedIdList(
    action.id,
    actionIds,
    actionsById,
    ctx,
    (idIndex) => [...path, 'actionIds', idIndex],
    LEGENDARY_REFERENCE_KINDS,
    {
      ...ACTION_REFERENCE_MESSAGES,
      invalidKind: actionReferenceInvalidKindMessage('legendary'),
    },
    new Set(),
  )
  if (actionIds.length < 2) return
  actionIds.forEach((id, idIndex) => {
    const target = actionsById.get(id)
    if (!target || !LEGENDARY_REFERENCE_KINDS.has(target.kind)) return
    if (MULTIATTACK_ATTACK_KINDS.has(target.kind)) return
    addCustomRefinementIssue(ctx, LEGENDARY_REFERENCE_ATTACK_CHOICE_MESSAGE, [
      ...path,
      'actionIds',
      idIndex,
    ])
  })
}

export function refineMonsterActionReferences(
  body: MonsterActionSectionBody,
  ctx: z.RefinementCtx,
  prefix: (string | number)[],
  options: { published: boolean },
): void {
  const actionsById = new Map(
    (body.actions ?? []).flatMap((action) =>
      action.id ? [[action.id, action as ActionReferenceRow] as const] : [],
    ),
  )
  const bonusById = new Map(
    (body.bonusActions ?? []).flatMap((action) =>
      action.id ? [[action.id, action as ActionReferenceRow] as const] : [],
    ),
  )
  for (const section of MONSTER_ACTION_SECTIONS) {
    monsterActionSectionRows<ActionReferenceRow>(body, section).forEach((action, index) => {
      refineOneActionReference(
        action,
        section,
        [...prefix, ...monsterActionSectionRowPath(section, index)],
        actionsById,
        bonusById,
        ctx,
        options,
      )
    })
  }
}
