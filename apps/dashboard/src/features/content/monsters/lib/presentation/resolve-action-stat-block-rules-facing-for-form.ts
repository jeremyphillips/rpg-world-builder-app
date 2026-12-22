import {
  availableBodyRows,
  FacingDocument,
  resolveAuthoredName,
  CHALLENGE_RATING_MECHANICS,
  MONSTER_ACTION_KINDS,
  resolveMonsterDraftAttackEntry,
  findSpellCastingSource,
  createSpellCatalogContext,
  resolveSpellReferenceOutcome,
  isMonsterActionAttackKind,
  isMultiattackAttackGroup,
  isMultiattackUseClause,
  multiattackPositiveInt,
  parseAuthoringRoll,
  monsterActionSectionRows,
  monsterRichTextIsEmpty,
  monsterReferencedActionIds,
  type DerivedFieldReason,
  type DerivedMonsterAttackLine,
  type FacingReason,
  type Monster,
  type MonsterAction,
  type MonsterActionDraft,
  type MonsterActionAttackProfile,
  type MonsterBonusAction,
  type MonsterLegendaryAction,
  type MonsterReaction,
  actionReferenceHeadings,
  buildSpellDisplayContext,
  MONSTER_UNRESOLVED_CATALOG_REFERENCE,
  formatMonsterMultiattackResult,
  resolveActionStatBlockRulesFacing,
  type FormatMonsterMultiattackResult,
  type MonsterActionRulesFacing,
  type SpellDisplayContext,
} from '@rpg/contracts'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import { resolveMonsterActionAttackPreviewReason } from '../actions/previews/monster-action-attack-summary'
import { monsterFormSectionRows } from '../actions/sections/monster-action-section-access'
import type { MonsterActionSection } from '../actions/references/monster-action-equipment-references'
import {
  monsterArmorClassRules,
  monsterEquipmentCatalog,
  monsterMagicPropertyProvider,
} from '../form/monster-form-derivation'
import type { MonsterFormValues } from '../form/monster-form-values'
import { normalizeMonsterDraftForPreview } from '../form/normalize-monster-form-values'

type PublishedAction = MonsterAction | MonsterBonusAction | MonsterReaction | MonsterLegendaryAction

export type MonsterActionRulesPreviewOutcome =
  | { status: 'unavailable'; reason: FacingReason; document?: FacingDocument }
  | { status: 'incomplete'; reason: FacingReason }
  | { status: 'invalid'; reason: FacingReason }
  | { status: 'failed'; reason: FacingReason }
  | {
      status: 'ready'
      facing: MonsterActionRulesFacing
      attackProfile?: MonsterActionAttackProfile
      attackLine?: DerivedMonsterAttackLine
    }

function allSectionRows(monster: Monster, section: MonsterActionSection): PublishedAction[] {
  if (section === 'legendaryActions') {
    return [...monsterActionSectionRows<MonsterLegendaryAction>(monster, 'legendaryActions')]
  }
  return [...(monster[section] as PublishedAction[])]
}

function availableSectionRows(monster: Monster, section: MonsterActionSection): PublishedAction[] {
  return availableBodyRows(allSectionRows(monster, section))
}

function equipmentCatalogReason(ctx: ContentFormCtx): FacingReason {
  if (ctx.equipmentCatalogStatus === 'error') {
    return { code: 'catalog-error', catalog: 'equipment' }
  }
  return { code: 'catalog-pending', catalog: 'equipment' }
}

function spellCatalogReason(ctx: ContentFormCtx): FacingReason {
  if (ctx.spellCatalogStatus === 'error') {
    return { code: 'catalog-error', catalog: 'spells' }
  }
  return { code: 'catalog-pending', catalog: 'spells' }
}

function attackCatalogReason(
  action: PublishedAction,
  monster: Monster,
  ctx: ContentFormCtx,
): FacingReason | undefined {
  if (action.kind !== 'weapon') return undefined
  if (ctx.equipmentCatalogStatus !== 'ready') return equipmentCatalogReason(ctx)

  const entry = monster.equipment?.find((row) => row.entryId === action.equipmentEntryId)
  const equipment = entry && monsterEquipmentCatalog(ctx).get(entry.equipmentId)
  if (equipment?.kind !== 'weapon') return { code: 'missing-equipment-reference' }
  return undefined
}

function referencedActionReason(
  action: PublishedAction,
  monster: Monster,
  ctx: ContentFormCtx,
): FacingReason | undefined {
  const targets =
    action.kind === 'multiattack' ? [...monster.actions, ...monster.bonusActions] : monster.actions
  for (const id of monsterReferencedActionIds(action)) {
    const target = targets.find((candidate) => candidate.id === id)
    if (!target) return { code: 'missing-action-reference' }
    if (target.kind !== 'weapon') continue
    const reason = attackCatalogReason(target, monster, ctx)
    if (reason) return reason
  }
  return undefined
}

function multiattackPublishedStepsReady(
  action: Extract<PublishedAction, { kind: 'multiattack' }>,
): boolean {
  return (action.steps ?? []).some((step) => {
    if (isMultiattackAttackGroup(step)) {
      return multiattackPositiveInt(step.count) !== undefined && step.actionIds.length > 0
    }
    if (!isMultiattackUseClause(step)) return false
    if (step.mode === 'choice') {
      return (step.choices ?? []).some((choice) => Boolean(choice.actionId))
    }
    return Boolean(step.actionId)
  })
}

function multiattackSpellChoices(action: Extract<PublishedAction, { kind: 'multiattack' }>) {
  const steps = [...action.steps, ...(action.alternative?.steps ?? [])]
  return [
    ...steps.flatMap<{ spellId?: string }>((step) => {
      if (!isMultiattackUseClause(step)) return []
      return step.mode === 'choice' ? (step.choices ?? []) : [step]
    }),
    ...(action.replacement?.choices ?? []),
  ]
}

function spellCatalogReferenceReason(
  spells: readonly { spellId?: string }[],
  ctx: ContentFormCtx,
): FacingReason | undefined {
  if (ctx.spellCatalogStatus !== 'ready') return spellCatalogReason(ctx)
  const catalog = createSpellCatalogContext({
    status: ctx.spellCatalogStatus,
    spellsById: ctx.spellCatalogById,
  })
  if (
    spells.some(
      ({ spellId }) =>
        spellId !== undefined &&
        resolveSpellReferenceOutcome(spellId, catalog).status === 'unresolved',
    )
  ) {
    return { code: 'missing-spell-reference' }
  }
  return undefined
}

function sharedCastingSourceReason(
  castingAbility: Extract<PublishedAction, { kind: 'spell' }>['castingAbility'] | undefined,
  monster: Monster,
): FacingReason | undefined {
  if (castingAbility?.kind !== 'shared') return undefined
  if (!castingAbility.entryId || !findSpellCastingSource(monster, castingAbility.entryId)) {
    return { code: 'missing-action-reference' }
  }
  return undefined
}

function multiattackCatalogBlockingReason(
  action: Extract<PublishedAction, { kind: 'multiattack' }>,
  monster: Monster,
  ctx: ContentFormCtx,
): FacingReason | undefined {
  const targets = [...monster.actions, ...monster.bonusActions]
  for (const id of monsterReferencedActionIds(action)) {
    const target = targets.find((candidate) => candidate.id === id)
    if (!target) continue
    if (target.kind === 'weapon') {
      const reason = attackCatalogReason(target, monster, ctx)
      if (reason) return reason
    }
  }
  const spells = multiattackSpellChoices(action)
  if (!spells.some(({ spellId }) => spellId !== undefined)) return undefined
  return ctx.spellCatalogStatus !== 'ready' ? spellCatalogReason(ctx) : undefined
}

function savingThrowDependencyReason(
  action: Extract<PublishedAction, { kind: 'save' }>,
  monster: Monster,
): FacingReason | undefined {
  const source =
    action.resolution?.method?.kind === 'saving-throw'
      ? action.resolution.method.dcSource
      : undefined
  return source?.kind === 'ability' && source.reference?.kind === 'shared'
    ? sharedCastingSourceReason(source.reference, monster)
    : undefined
}

function selectedActionDependencyReason(
  action: PublishedAction,
  monster: Monster,
  ctx: ContentFormCtx,
): FacingReason | undefined {
  switch (action.kind) {
    case 'multiattack':
      return multiattackCatalogBlockingReason(action, monster, ctx)
    case 'action-reference':
    case 'parry':
      return referencedActionReason(action, monster, ctx)
    case 'save':
      return savingThrowDependencyReason(action, monster)
    case 'weapon':
      return attackCatalogReason(action, monster, ctx)
    case 'spell':
      return (
        sharedCastingSourceReason(action.castingAbility, monster) ??
        spellCatalogReferenceReason(action.spells, ctx)
      )
    default:
      return undefined
  }
}

function derivedAttackReason(
  reason: DerivedFieldReason,
  values: MonsterFormValues,
  ctx: ContentFormCtx,
  action: PublishedAction,
): FacingReason {
  if (reason === 'missing-input') return incompleteReasonForAction(action, values, ctx)
  if (reason === 'missing-reference') return { code: 'unresolvable-record' }
  if (reason === 'conflict') return { code: 'derived-conflict' }
  return { code: 'unexpected' }
}

function incompleteReasonForAction(
  action: PublishedAction,
  values: MonsterFormValues,
  ctx: ContentFormCtx,
): FacingReason {
  if (action.kind === 'multiattack') return { code: 'missing-multiattack-steps' }
  if (action.kind === 'spell') return { code: 'missing-spell-configuration' }
  if (action.kind === 'weapon' || action.kind === 'natural-weapon' || action.kind === 'attack') {
    return resolveMonsterActionAttackPreviewReason({ ctx, values, action })
  }
  return { code: 'missing-rules-text' }
}

function rawFormActionRow(
  values: MonsterFormValues,
  section: MonsterActionSection,
  actionId: string,
): MonsterActionDraft | undefined {
  return monsterFormSectionRows(values, section).find((row) => row.id === actionId) as
    | MonsterActionDraft
    | undefined
}

function formAttackDamageRollIsComplete(
  values: MonsterFormValues,
  section: MonsterActionSection,
  actionId: string,
  kind: (typeof MONSTER_ACTION_KINDS)[number],
): boolean {
  if (!isMonsterActionAttackKind(kind)) return true
  const row = rawFormActionRow(values, section, actionId)
  if (!row || row.kind !== kind || !('damage' in row)) return true
  const damage = parseAuthoringRoll(row.damage)
  return damage.outcome === 'complete' || (row.kind === 'weapon' && damage.outcome === 'empty')
}

function unavailableActionFacing(
  action: PublishedAction,
  reason: FacingReason,
): Extract<MonsterActionRulesPreviewOutcome, { status: 'unavailable' }> {
  const description = 'description' in action ? action.description?.trim() : undefined
  if (!description || monsterRichTextIsEmpty(description)) return { status: 'unavailable', reason }
  const document = FacingDocument.create(
    resolveAuthoredName(action.name ?? ''),
    [],
    [{ kind: 'richText', html: description }],
  )
  return { status: 'unavailable', reason, document }
}

function facingHasRulesBody(facing: MonsterActionRulesFacing): boolean {
  if (facing.rulesProse && facing.rulesProse.length > 0) return true
  if (facing.attackLine && facing.attackLine !== MONSTER_UNRESOLVED_CATALOG_REFERENCE) {
    return true
  }
  if (facing.descriptionHtml && !monsterRichTextIsEmpty(facing.descriptionHtml)) return true
  return false
}

// fallow-ignore-next-line complexity
export function resolveActionStatBlockRulesFacingForForm(input: {
  values: MonsterFormValues
  ctx: ContentFormCtx
  actionId: string
  section: MonsterActionSection
}): MonsterActionRulesPreviewOutcome {
  let normalized: Monster
  let action: PublishedAction
  let availableRows: PublishedAction[]
  let attackDraft: ReturnType<typeof resolveMonsterDraftAttackEntry> | undefined
  let spellContext: SpellDisplayContext

  try {
    normalized = normalizeMonsterDraftForPreview(input.values, {
      intent: 'draft',
      mode: 'create',
      armorClassRules: monsterArmorClassRules(input.ctx),
    })
    const sectionDraftRows = allSectionRows(normalized, input.section)
    availableRows = availableSectionRows(normalized, input.section)
    const selected = sectionDraftRows.find((row) => row.id === input.actionId)
    if (!selected) return { status: 'incomplete', reason: { code: 'missing-rules-text' } }

    if (!MONSTER_ACTION_KINDS.includes(selected.kind)) {
      return { status: 'invalid', reason: { code: 'unsupported-kind' } }
    }

    action = selected
    if (action.kind === 'weapon' && !action.equipmentEntryId) {
      return { status: 'incomplete', reason: { code: 'missing-attack-input', field: 'equipment' } }
    }
    if (action.kind === 'spell' && !action.spells?.some(({ spellId }) => Boolean(spellId))) {
      return { status: 'incomplete', reason: { code: 'missing-spell-configuration' } }
    }
    const reason = selectedActionDependencyReason(action, normalized, input.ctx)
    if (reason) return unavailableActionFacing(action, reason)

    const magicPropertyProvider = monsterMagicPropertyProvider(input.ctx)
    if (isMonsterActionAttackKind(action.kind)) {
      attackDraft = resolveMonsterDraftAttackEntry({
        action,
        monster: normalized,
        section: input.section,
        equipmentCatalog: monsterEquipmentCatalog(input.ctx),
        proficiencyBonus: CHALLENGE_RATING_MECHANICS[normalized.challengeRating]?.proficiencyBonus,
        magicPropertyProvider,
      })
    }
    const catalogState = 'ready' as const
    spellContext = buildSpellDisplayContext({
      monster: normalized,
      equipmentById: monsterEquipmentCatalog(input.ctx),
      catalogState,
      spellsById: input.ctx.spellCatalogById,
      spellCatalogStatus: input.ctx.spellCatalogStatus === 'ready' ? 'ready' : 'unavailable',
      magicPropertyProvider,
    })
  } catch (error) {
    console.error('resolveActionStatBlockRulesFacingForForm failed', {
      actionId: input.actionId,
      section: input.section,
      error,
    })
    return { status: 'failed', reason: { code: 'unexpected' } }
  }

  if (attackDraft?.result.status === 'unavailable') {
    const { reason } = attackDraft.result
    return {
      status: reason === 'missing-input' ? 'incomplete' : 'unavailable',
      reason: derivedAttackReason(reason, input.values, input.ctx, action),
    }
  }

  const attackLine = attackDraft?.result.value
  const derived = attackLine
    ? {
        attacks: [attackLine],
        proficiencyBonus: CHALLENGE_RATING_MECHANICS[normalized.challengeRating]?.proficiencyBonus,
        spellcasting: [],
      }
    : null
  const headings = actionReferenceHeadings(availableRows, spellContext)

  let multiattackFormatted: FormatMonsterMultiattackResult | undefined
  if (action.kind === 'multiattack') {
    multiattackFormatted = formatMonsterMultiattackResult({
      monsterName: normalized.name,
      action,
      actions: normalized.actions,
      bonusActions: normalized.bonusActions as MonsterAction[],
      equipment: normalized.equipment,
      equipmentCatalog: monsterEquipmentCatalog(input.ctx),
      magicPropertyProvider: monsterMagicPropertyProvider(input.ctx),
      spellsById: input.ctx.spellCatalogById,
      spellCatalogStatus: input.ctx.spellCatalogStatus === 'ready' ? 'ready' : 'unavailable',
    })
  }

  let facing: ReturnType<typeof resolveActionStatBlockRulesFacing>
  try {
    facing = resolveActionStatBlockRulesFacing(
      action,
      input.section,
      derived,
      'ready',
      spellContext,
      headings,
      multiattackFormatted,
    )
  } catch (error) {
    console.error('resolveActionStatBlockRulesFacing failed', {
      actionId: input.actionId,
      section: input.section,
      error,
    })
    return { status: 'failed', reason: { code: 'unexpected' } }
  }

  if (action.kind === 'multiattack') {
    if (!multiattackPublishedStepsReady(action)) {
      return {
        status: 'incomplete',
        reason: { code: 'missing-multiattack-steps' },
      }
    }
    if (multiattackFormatted?.status === 'unavailable' && multiattackFormatted.reason) {
      const document =
        multiattackFormatted.sentence && facing.document.blocks.length > 0
          ? facing.document
          : undefined
      return {
        status: 'unavailable',
        reason: multiattackFormatted.reason,
        ...(document ? { document } : {}),
      }
    }
  }

  if (!facingHasRulesBody(facing)) {
    return {
      status: 'incomplete',
      reason: incompleteReasonForAction(action, input.values, input.ctx),
    }
  }

  const formAction = rawFormActionRow(input.values, input.section, input.actionId)
  if (
    formAction &&
    isMonsterActionAttackKind(formAction.kind) &&
    !formAttackDamageRollIsComplete(input.values, input.section, input.actionId, formAction.kind)
  ) {
    return {
      status: 'incomplete',
      reason: resolveMonsterActionAttackPreviewReason({
        ctx: input.ctx,
        values: input.values,
        action: formAction,
      }),
    }
  }

  return {
    status: 'ready',
    facing,
    ...(attackDraft?.profile ? { attackProfile: attackDraft.profile } : {}),
    ...(attackLine ? { attackLine } : {}),
  }
}
