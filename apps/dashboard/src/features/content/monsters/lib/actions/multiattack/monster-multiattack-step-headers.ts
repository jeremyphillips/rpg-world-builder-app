import {
  createSpellCatalogContext,
  isMultiattackAttackGroup,
  isMultiattackUseClause,
  joinNaturalList,
  MONSTER_ACTION_UNRESOLVED_REFERENCE,
  multiattackPositiveInt,
  presentSpellReferenceDisplayName,
  resolveMultiattackSpellCastLabel,
  resolveSpellReferenceOutcome,
  type MultiattackAttackGroup,
  type MultiattackSpellActionForCastLabel,
  type MultiattackUseChoice,
  type MultiattackUseSingle,
} from '@rpg/contracts'

import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import {
  MONSTER_MULTIATTACK_ATTACK_GROUP_LABEL,
  MONSTER_MULTIATTACK_CHOOSE_AN_ACTION_LABEL,
  MONSTER_MULTIATTACK_CHOOSE_ATTACKS_LABEL,
  MONSTER_MULTIATTACK_CHOOSE_BETWEEN_ACTIONS_LABEL,
  MONSTER_MULTIATTACK_IN_ANY_COMBINATION_LABEL,
  multiattackStepAttackCountLabel,
  multiattackStepUseRepetitionSuffix,
  multiattackUseOneOfActionsLabel,
} from './monster-multiattack-form-labels'
import type { MonsterActionSection } from '../references/monster-action-equipment-references'
import { monsterActionRowDisplayTitles } from '../list/monster-action-row-display-titles'
import type { MonsterActionDraftRow } from '../draft/monster-action-presets'
import type { MonsterFormValues } from '../../form/monster-form-values'
import { multiattackRowsWithFallback } from './monster-multiattack-form-options'
import { multiattackStepScopeSectionRowsDependsOn } from './monster-multiattack-form-options'

export const MULTIATTACK_STEP_HEADER_DEPENDS_ON = [
  '../../../../actions',
  '../../../../equipment',
  '../../../../bonusActions',
] as const

const SECTION_ROWS_WATCH_KEY = '../../../../actions' as const

function sectionRowsFromWatched(
  watched: Record<string, unknown> | undefined,
  section: MonsterActionSection,
  fallbackRows: readonly MonsterActionDraftRow[],
): MonsterActionDraftRow[] {
  const rootActions = watched?.[SECTION_ROWS_WATCH_KEY]
  if (Array.isArray(rootActions) && rootActions.length > 0) {
    return rootActions as MonsterActionDraftRow[]
  }
  const key = multiattackStepScopeSectionRowsDependsOn(section)
  return multiattackRowsWithFallback(watched ?? {}, key, fallbackRows)
}

function formValuesFromWatched(watched: Record<string, unknown> | undefined): MonsterFormValues {
  return {
    actions: watched?.['../../../../actions'],
    equipment: watched?.['../../../../equipment'],
    bonusActions: watched?.['../../../../bonusActions'],
  } as MonsterFormValues
}

function resolveName(
  actionId: string | undefined,
  titles: Map<string, string>,
): string | undefined {
  if (!actionId?.trim()) return undefined
  return titles.get(actionId) ?? MONSTER_ACTION_UNRESOLVED_REFERENCE
}

function spellCatalogLabelCtx(ctx: ContentFormCtx) {
  return {
    spellCatalogStatus:
      ctx.spellCatalogStatus === 'ready' ? ('ready' as const) : ('unavailable' as const),
    spellsById: ctx.spellCatalogById,
  }
}

function spellActionForInvocation(
  actionId: string | undefined,
  rows: readonly MonsterActionDraftRow[],
): MultiattackSpellActionForCastLabel | undefined {
  if (!actionId?.trim()) return undefined
  const row = rows.find((candidate) => candidate.id === actionId)
  return row?.kind === 'spell' ? (row as MultiattackSpellActionForCastLabel) : undefined
}

function spellName(
  actionId: string | undefined,
  spellId: string | undefined,
  rows: readonly MonsterActionDraftRow[],
  ctx: ContentFormCtx,
): string | undefined {
  if (!spellId?.trim()) return undefined
  const spellAction = spellActionForInvocation(actionId, rows)
  if (!spellAction) return undefined
  if (ctx.spellCatalogStatus !== 'ready') return undefined
  const label = resolveMultiattackSpellCastLabel(spellAction, spellId, spellCatalogLabelCtx(ctx))
  return label ?? undefined
}

function spellNameForProse(
  actionId: string | undefined,
  spellId: string | undefined,
  rows: readonly MonsterActionDraftRow[],
  ctx: ContentFormCtx,
): string | undefined {
  if (!spellId?.trim()) return undefined
  const spellAction = spellActionForInvocation(actionId, rows)
  if (spellAction) {
    if (ctx.spellCatalogStatus === 'ready') {
      const label = resolveMultiattackSpellCastLabel(
        spellAction,
        spellId,
        spellCatalogLabelCtx(ctx),
      )
      return label ?? MONSTER_ACTION_UNRESOLVED_REFERENCE
    }
    const catalog = createSpellCatalogContext({
      status: ctx.spellCatalogStatus ?? 'pending',
      spellsById: ctx.spellCatalogById,
    })
    return presentSpellReferenceDisplayName(resolveSpellReferenceOutcome(spellId, catalog))
  }
  if (ctx.spellCatalogStatus === 'ready') {
    return MONSTER_ACTION_UNRESOLVED_REFERENCE
  }
  const catalog = createSpellCatalogContext({
    status: ctx.spellCatalogStatus ?? 'pending',
    spellsById: ctx.spellCatalogById,
  })
  return presentSpellReferenceDisplayName(resolveSpellReferenceOutcome(spellId, catalog))
}

function attackGroupPrimary(step: MultiattackAttackGroup): string {
  const count = multiattackPositiveInt(step.count)
  if (count === undefined) return MONSTER_MULTIATTACK_ATTACK_GROUP_LABEL
  return multiattackStepAttackCountLabel(count)
}

function attackIds(step: MultiattackAttackGroup): string[] {
  return Array.isArray(step.actionIds)
    ? step.actionIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
    : []
}

function attackGroupSummary(
  step: MultiattackAttackGroup,
  titles: Map<string, string>,
): string | undefined {
  const ids = attackIds(step)
  if (ids.length === 0) return MONSTER_MULTIATTACK_CHOOSE_ATTACKS_LABEL
  const names = ids.map((id) => resolveName(id, titles) ?? MONSTER_ACTION_UNRESOLVED_REFERENCE)
  const list = joinNaturalList(names, { conjunction: 'or' })
  const count = multiattackPositiveInt(step.count)
  if (names.length > 1 && count !== undefined && count > 1) {
    return `${list}, ${MONSTER_MULTIATTACK_IN_ANY_COMBINATION_LABEL}`
  }
  return list
}

function formatMultiattackUseOperation(
  step: Pick<MultiattackUseSingle, 'optional' | 'count'>,
  name: string,
): string {
  const prefix = step.optional === true ? 'Can use' : 'Use'
  const suffix = multiattackStepUseRepetitionSuffix(step.count)
  return suffix ? `${prefix} ${name} ${suffix}` : `${prefix} ${name}`
}

function singleUsePrimary(
  step: MultiattackUseSingle,
  titles: Map<string, string>,
  rows: readonly MonsterActionDraftRow[],
  ctx: ContentFormCtx,
): string {
  const name = resolveName(typeof step.actionId === 'string' ? step.actionId : undefined, titles)
  if (!name) return MONSTER_MULTIATTACK_CHOOSE_AN_ACTION_LABEL
  const spellId = typeof step.spellId === 'string' ? step.spellId : undefined
  const actionId = typeof step.actionId === 'string' ? step.actionId : undefined
  const spell = spellNameForProse(actionId, spellId, rows, ctx)
  if (spell) {
    const verb = step.optional === true ? 'Can cast' : 'Cast'
    const suffix = multiattackStepUseRepetitionSuffix(step.count)
    return suffix ? `${verb} ${spell} ${suffix}` : `${verb} ${spell}`
  }
  return formatMultiattackUseOperation(step, name)
}

function singleUseSummary(
  step: MultiattackUseSingle,
  titles: Map<string, string>,
  rows: readonly MonsterActionDraftRow[],
  ctx: ContentFormCtx,
): string | undefined {
  const name = resolveName(typeof step.actionId === 'string' ? step.actionId : undefined, titles)
  if (!name) return undefined
  const spellId = typeof step.spellId === 'string' ? step.spellId : undefined
  if (!spellId?.trim()) return undefined
  const actionId = typeof step.actionId === 'string' ? step.actionId : undefined
  if (ctx.spellCatalogStatus === 'ready' && !spellActionForInvocation(actionId, rows)) {
    return MONSTER_ACTION_UNRESOLVED_REFERENCE
  }
  const spell = spellName(actionId, spellId, rows, ctx)
  if (!spell) return MONSTER_ACTION_UNRESOLVED_REFERENCE
  return name
}

function choicePhrase(
  row: unknown,
  titles: Map<string, string>,
  rows: readonly MonsterActionDraftRow[],
  ctx: ContentFormCtx,
): string | undefined {
  if (row === null || typeof row !== 'object') return undefined
  const record = row as { actionId?: unknown; spellId?: unknown }
  const actionId = typeof record.actionId === 'string' ? record.actionId : undefined
  const name = resolveName(actionId, titles)
  if (!name) return undefined
  const spellId = typeof record.spellId === 'string' ? record.spellId : undefined
  if (!spellId?.trim()) return name
  const spell = spellNameForProse(actionId, spellId, rows, ctx)
  return `${name} to cast ${spell ?? MONSTER_ACTION_UNRESOLVED_REFERENCE}`
}

function choicePhrases(
  step: MultiattackUseChoice,
  titles: Map<string, string>,
  rows: readonly MonsterActionDraftRow[],
  ctx: ContentFormCtx,
): string[] {
  const choices = Array.isArray(step.choices) ? step.choices : []
  return choices.flatMap((row) => {
    const phrase = choicePhrase(row, titles, rows, ctx)
    return phrase ? [phrase] : []
  })
}

function choiceUsePrimary(phrases: readonly string[]): string {
  if (phrases.length >= 2 && phrases.length <= 3) {
    return `Use ${joinNaturalList(phrases, { conjunction: 'or' })}`
  }
  if (phrases.length > 3) return multiattackUseOneOfActionsLabel(phrases.length)
  return MONSTER_MULTIATTACK_CHOOSE_BETWEEN_ACTIONS_LABEL
}

function choiceUseSummary(phrases: readonly string[]): string | undefined {
  if (phrases.length === 0) return MONSTER_MULTIATTACK_CHOOSE_AN_ACTION_LABEL
  if (phrases.length === 1) return phrases[0]
  if (phrases.length > 3) return joinNaturalList(phrases, { conjunction: 'or' })
  return undefined
}

export function multiattackStepHeaderPrimary(
  step: Record<string, unknown>,
  _index: number,
  watched: Record<string, unknown> | undefined,
  input: {
    section: MonsterActionSection
    fallbackRows: readonly MonsterActionDraftRow[]
    ctx: ContentFormCtx
  },
): string | undefined {
  if (isMultiattackAttackGroup(step)) return attackGroupPrimary(step)
  if (!isMultiattackUseClause(step)) return MONSTER_MULTIATTACK_ATTACK_GROUP_LABEL
  const useStep = step
  const rows = sectionRowsFromWatched(watched, input.section, input.fallbackRows)
  const titles = monsterActionRowDisplayTitles(
    rows,
    formValuesFromWatched(watched),
    input.ctx,
    input.section,
  )
  if (useStep.mode === 'choice') {
    return choiceUsePrimary(choicePhrases(useStep, titles, rows, input.ctx))
  }
  return singleUsePrimary(useStep, titles, rows, input.ctx)
}

export function multiattackStepHeaderSummary(
  step: Record<string, unknown>,
  _index: number,
  watched: Record<string, unknown> | undefined,
  input: {
    section: MonsterActionSection
    fallbackRows: readonly MonsterActionDraftRow[]
    ctx: ContentFormCtx
  },
): string | undefined {
  if (isMultiattackAttackGroup(step)) {
    const rows = sectionRowsFromWatched(watched, input.section, input.fallbackRows)
    const titles = monsterActionRowDisplayTitles(
      rows,
      formValuesFromWatched(watched),
      input.ctx,
      input.section,
    )
    return attackGroupSummary(step, titles)
  }
  if (!isMultiattackUseClause(step)) return undefined
  const useStep = step
  const rows = sectionRowsFromWatched(watched, input.section, input.fallbackRows)
  const titles = monsterActionRowDisplayTitles(
    rows,
    formValuesFromWatched(watched),
    input.ctx,
    input.section,
  )
  if (useStep.mode === 'choice') {
    return choiceUseSummary(choicePhrases(useStep, titles, rows, input.ctx))
  }
  return singleUseSummary(useStep, titles, rows, input.ctx)
}
