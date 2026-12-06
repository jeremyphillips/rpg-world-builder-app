import type { MonsterAction } from '../../../content/monster/action/index'
import type { MagicPropertyDefinitionProvider } from '../../../content/equipment/instance/magic-property'
import type { EquipmentInstance } from '../../../content/equipment/instance/instance'
import type { CreatureEquipmentCatalog } from '../../creature/equipment/equipment'
import {
  isMultiattackAttackGroup,
  isMultiattackUseClause,
  multiattackAlternativePublishedSchema,
  multiattackAttackGroupPublishedSchema,
  multiattackPositiveInt,
  multiattackPublishedStepSchema,
  multiattackUseChoicePublishedSchema,
  multiattackUseSinglePublishedSchema,
  type MultiattackAlternative,
  type MultiattackPublishedStep,
  type MultiattackReplacement,
} from '../../../content/monster/action/multiattack/multiattack-schemas'
import { multiattackUseRepetitionPhrase } from '../../../content/monster/action/multiattack/multiattack-use-repetition'
import { formatSpellCastAtLevelName } from '../../../content/spell/format-spell-cast-level'
import { formatCardinalWord, joinNaturalList } from '../../../primitives/prose'
import {
  MOVEMENT_ALLOWANCE_ENTRIES,
  type MovementAllowance,
} from '../../../vocab/movement-allowance'
import {
  resolveMonsterActionIdentity,
  type MonsterActionEquipmentCatalogStatus,
} from '../action/resolve-monster-action-identity'
import { formatMonsterStatBlockSubject } from './spell-entry-presentation'
import type { MonsterReferencedSpell } from '../action/reaction-trigger'
import { multiattackIfAvailableSuffix } from '../action/multiattack-if-available'

type MultiattackAction = Extract<MonsterAction, { kind: 'multiattack' }>

const REFERENCE_ATTACK_KINDS = new Set(['weapon', 'natural-weapon', 'attack'])

export type FormatMonsterMultiattackReason =
  | { code: 'missing-action-reference' }
  | { code: 'missing-spell-reference' }

export type FormatMonsterMultiattackResult =
  | { status: 'ready'; sentence: string }
  | { status: 'unavailable'; sentence?: string; reason?: FormatMonsterMultiattackReason }

type ActionReference = {
  id?: string
  kind?: string
  name?: string
  description?: string
  onceUntilNextTurn?: boolean
  actionIds: readonly string[]
  movement?: {
    allowance: MovementAllowance
    withoutOpportunityAttacks?: true
  }
}

type FormatContext = {
  monsterName: string
  actions: readonly MonsterAction[]
  bonusActions?: readonly MonsterAction[]
  equipment: readonly EquipmentInstance[]
  equipmentCatalog: CreatureEquipmentCatalog
  equipmentCatalogStatus?: MonsterActionEquipmentCatalogStatus
  magicPropertyProvider?: MagicPropertyDefinitionProvider
  spellsById?: ReadonlyMap<string, MonsterReferencedSpell>
  spellCatalogStatus?: 'ready' | 'unavailable'
}

type MultiattackInvocationReference = {
  actionId: string
  spellId?: string
}

type ResolvedMultiattackInvocation = {
  actionName: string
  actionKind: string
}

type FormatStepResult =
  | { ok: true; phrase: string }
  | { ok: false; reason: FormatMonsterMultiattackReason; partialPhrase?: string }

const MISSING_ACTION_REFERENCE: FormatMonsterMultiattackReason = {
  code: 'missing-action-reference',
}

function formatSequenceFailureWithPrefix(
  reason: FormatMonsterMultiattackReason,
  realizedStepPhrases: readonly string[],
  buildPartialPhrase: (phrases: readonly string[]) => string | undefined,
): FormatStepResult {
  if (realizedStepPhrases.length === 0) {
    return { ok: false, reason }
  }
  const partialPhrase = buildPartialPhrase(realizedStepPhrases)
  if (!partialPhrase) {
    return { ok: false, reason }
  }
  return { ok: false, reason, partialPhrase }
}

function resolvePublishedMultiattackStep(
  step: unknown,
):
  | { status: 'ready'; step: MultiattackPublishedStep }
  | { status: 'invalid'; reason: FormatMonsterMultiattackReason } {
  const parsed = multiattackPublishedStepSchema.safeParse(step)
  if (parsed.success) {
    return { status: 'ready', step: parsed.data }
  }

  if (!step || typeof step !== 'object') {
    return { status: 'invalid', reason: MISSING_ACTION_REFERENCE }
  }

  const record = step as Record<string, unknown>
  if (isMultiattackUseClause(record)) {
    if (record.mode === 'choice') {
      const choiceParsed = multiattackUseChoicePublishedSchema.safeParse(record)
      if (choiceParsed.success) {
        return { status: 'ready', step: choiceParsed.data }
      }
      return { status: 'invalid', reason: MISSING_ACTION_REFERENCE }
    }

    const singleParsed = multiattackUseSinglePublishedSchema.safeParse(record)
    if (singleParsed.success) {
      return { status: 'ready', step: singleParsed.data }
    }
    if (typeof record.actionId === 'string' && record.actionId.trim().length > 0) {
      const legacySingle = multiattackUseSinglePublishedSchema.safeParse({
        kind: 'use',
        mode: 'single',
        actionId: record.actionId,
        count: record.count,
        spellId: record.spellId,
        optional: record.optional,
      })
      if (legacySingle.success) {
        return { status: 'ready', step: legacySingle.data }
      }
    }
    return { status: 'invalid', reason: MISSING_ACTION_REFERENCE }
  }

  if (isMultiattackAttackGroup(record)) {
    const groupParsed = multiattackAttackGroupPublishedSchema.safeParse(record)
    if (groupParsed.success) {
      return { status: 'ready', step: groupParsed.data }
    }
    return { status: 'invalid', reason: MISSING_ACTION_REFERENCE }
  }

  return { status: 'invalid', reason: MISSING_ACTION_REFERENCE }
}

function sectionRows(ctx: FormatContext): readonly MonsterAction[] {
  return [...ctx.actions, ...(ctx.bonusActions ?? [])]
}

function resolvePeerAction(id: string, ctx: FormatContext): MonsterAction | undefined {
  return sectionRows(ctx).find((entry) => entry.id === id)
}

function referencedActionName(
  id: string,
  ctx: FormatContext,
): { name?: string; kind?: string; action?: MonsterAction } {
  const action = sectionRows(ctx).find((entry) => entry.id === id)
  if (!action) return {}
  const identity = resolveMonsterActionIdentity({
    action,
    equipment: ctx.equipment,
    equipmentCatalog: ctx.equipmentCatalog,
    magicPropertyProvider: ctx.magicPropertyProvider,
    equipmentCatalogStatus: ctx.equipmentCatalogStatus ?? 'ready',
  })
  if (action.kind === 'weapon' && identity.sourceState !== 'resolved') return {}
  const name = identity.displayName.trim()
  return {
    name: name.length > 0 ? name : undefined,
    kind: action.kind,
    action,
  }
}

export type MultiattackSpellCastLabelContext = Pick<
  FormatContext,
  'spellsById' | 'spellCatalogStatus'
>

export type MultiattackSpellActionForCastLabel = {
  kind: 'spell'
  spells?: readonly { spellId?: string; castAtLevel?: number }[]
}

/** Spell pin label for multiattack invocations (honors entry `castAtLevel`). */
export function resolveMultiattackSpellCastLabel(
  spellAction: MultiattackSpellActionForCastLabel,
  spellId: string,
  ctx: MultiattackSpellCastLabelContext,
): string | undefined {
  const entry = spellAction.spells?.find((row) => row.spellId === spellId)
  if (!entry) return undefined
  const catalog = ctx.spellCatalogStatus === 'ready' ? ctx.spellsById?.get(spellId) : undefined
  if (!catalog) return undefined
  return formatSpellCastAtLevelName({
    name: catalog.name,
    castAtLevel: entry.castAtLevel,
    spellLevel: catalog.level,
  })
}

function spellEntryLabel(
  spellAction: Extract<MonsterAction, { kind: 'spell' }>,
  spellId: string,
  ctx: FormatContext,
): string | undefined {
  return resolveMultiattackSpellCastLabel(spellAction, spellId, ctx)
}

function resolveMultiattackInvocation(
  ref: MultiattackInvocationReference,
  ctx: FormatContext,
):
  | { ok: true; value: ResolvedMultiattackInvocation; spellCastLabel?: string }
  | { ok: false; reason: FormatMonsterMultiattackReason } {
  const resolved = referencedActionName(ref.actionId, ctx)
  if (!resolved.name || !resolved.kind) {
    return { ok: false, reason: { code: 'missing-action-reference' } }
  }
  if (!ref.spellId) {
    return {
      ok: true,
      value: { actionName: resolved.name, actionKind: resolved.kind },
    }
  }
  if (resolved.kind !== 'spell') {
    return { ok: false, reason: { code: 'missing-spell-reference' } }
  }
  if (ctx.spellCatalogStatus !== 'ready') {
    return {
      ok: true,
      value: { actionName: resolved.name, actionKind: resolved.kind },
    }
  }
  const spellAction = resolved.action as Extract<MonsterAction, { kind: 'spell' }>
  const spellCastLabel = spellEntryLabel(spellAction, ref.spellId, ctx)
  if (!spellCastLabel) {
    return { ok: false, reason: { code: 'missing-spell-reference' } }
  }
  return {
    ok: true,
    value: { actionName: resolved.name, actionKind: resolved.kind },
    spellCastLabel,
  }
}

function invocationUseLabel(
  invocation: ResolvedMultiattackInvocation,
  spellCastLabel?: string,
): string {
  if (spellCastLabel) {
    return `${invocation.actionName} to cast ${spellCastLabel}`
  }
  return invocation.actionName
}

function invocationReplacementPhrase(
  invocation: ResolvedMultiattackInvocation,
  spellCastLabel?: string,
): string {
  if (REFERENCE_ATTACK_KINDS.has(invocation.actionKind)) {
    return `a ${invocation.actionName} attack`
  }
  return `a use of ${invocationUseLabel(invocation, spellCastLabel)}`
}

function letterLabel(index: number): string {
  return String.fromCharCode(65 + index)
}

function formatReplacementChoiceList(phrases: readonly string[]): string {
  if (phrases.length === 1) return phrases[0]!
  const allUseOf = phrases.every((phrase) => phrase.startsWith('a use of'))
  const listed = phrases
    .map((phrase, index) => {
      const body = allUseOf ? phrase.replace(/^a use of /, '') : phrase
      return `(${letterLabel(index)}) ${body}`
    })
    .join(' or ')
  return allUseOf ? `a use of ${listed}` : listed
}

function formatReplacementTargetPhrase(
  replacement: MultiattackReplacement,
  replacementCount: number,
  ctx: FormatContext,
): FormatStepResult {
  if (replacement.attackWord === 'any') return { ok: true, phrase: 'any attack' }
  if (replacement.replacesActionId) {
    const target = referencedActionName(replacement.replacesActionId, ctx)
    if (!target.name) return { ok: false, reason: { code: 'missing-action-reference' } }
    return { ok: true, phrase: `the ${target.name} attack` }
  }
  if (replacementCount === 1) return { ok: true, phrase: 'one attack' }
  return { ok: true, phrase: `${formatCardinalWord(replacementCount)} attacks` }
}

function formatReplacementPhrase(
  replacement: MultiattackReplacement,
  ctx: FormatContext,
): FormatStepResult {
  const replacementCount = multiattackPositiveInt(replacement.count)
  const choices = replacement.choices ?? []
  const hasChoices =
    replacementCount &&
    choices.length > 0 &&
    choices.every((choice) => Boolean(choice.actionId?.trim()))
  if (!hasChoices) return { ok: false, reason: { code: 'missing-action-reference' } }

  const phrases: string[] = []
  for (const choice of choices) {
    const invocation = resolveMultiattackInvocation(choice, ctx)
    if (!invocation.ok) return invocation
    phrases.push(invocationReplacementPhrase(invocation.value, invocation.spellCastLabel))
  }

  const targetPhrase = formatReplacementTargetPhrase(replacement, replacementCount, ctx)
  if (!targetPhrase.ok) return targetPhrase

  const choiceText = formatReplacementChoiceList(phrases)
  const available = multiattackIfAvailableSuffix(choices, (actionId) =>
    resolvePeerAction(actionId, ctx),
  )
  return {
    ok: true,
    phrase: `It can replace ${targetPhrase.phrase} with ${choiceText}${available}`,
  }
}

function formatUseSinglePhrase(
  step: Extract<MultiattackPublishedStep, { kind: 'use'; mode: 'single' }>,
  ctx: FormatContext,
): FormatStepResult {
  const invocation = resolveMultiattackInvocation(step, ctx)
  if (!invocation.ok) return invocation
  const verb = step.optional ? 'can use' : 'uses'
  const label = invocationUseLabel(invocation.value, invocation.spellCastLabel)
  const repetition = multiattackUseRepetitionPhrase(step.count)
  const available = multiattackIfAvailableSuffix(
    [{ actionId: step.actionId, spellId: step.spellId }],
    (actionId) => resolvePeerAction(actionId, ctx),
    { skip: Boolean(step.optional) },
  )
  return { ok: true, phrase: `${verb} ${label}${repetition}${available}` }
}

function formatUseChoicePhrase(
  step: Extract<MultiattackPublishedStep, { kind: 'use'; mode: 'choice' }>,
  ctx: FormatContext,
): FormatStepResult {
  const labels: string[] = []
  for (const choice of step.choices) {
    const invocation = resolveMultiattackInvocation(choice, ctx)
    if (!invocation.ok) return invocation
    labels.push(invocationUseLabel(invocation.value, invocation.spellCastLabel))
  }
  const list = joinNaturalList(labels, { conjunction: 'or' })
  const available = multiattackIfAvailableSuffix(step.choices, (actionId) =>
    resolvePeerAction(actionId, ctx),
  )
  return { ok: true, phrase: `uses ${list}${available}` }
}

function attackGroupFragment(
  step: { count: unknown; actionIds: readonly string[] },
  ctx: FormatContext,
): FormatStepResult {
  if (step.actionIds.length === 0) {
    return { ok: false, reason: { code: 'missing-action-reference' } }
  }
  const stepCount = multiattackPositiveInt(step.count)
  if (!stepCount) return { ok: false, reason: { code: 'missing-action-reference' } }
  const names = step.actionIds.map((id) => referencedActionName(id, ctx).name)
  if (names.some((name) => !name)) {
    return { ok: false, reason: { code: 'missing-action-reference' } }
  }
  const countLabel = formatCardinalWord(stepCount)
  if (step.actionIds.length === 1) {
    const name = names[0]!
    const noun = stepCount === 1 ? 'attack' : 'attacks'
    return { ok: true, phrase: `${countLabel} ${name} ${noun}` }
  }
  const noun = stepCount === 1 ? 'attack' : 'attacks'
  return {
    ok: true,
    phrase: `${countLabel} ${noun}, using ${joinNaturalList(names as string[], { conjunction: 'or' })} in any combination`,
  }
}

function formatPublishedStep(step: MultiattackPublishedStep, ctx: FormatContext): FormatStepResult {
  if (isMultiattackAttackGroup(step)) {
    return attackGroupFragment(step, ctx)
  }
  if (isMultiattackUseClause(step)) {
    if (step.mode === 'choice') {
      return formatUseChoicePhrase(
        step as Extract<MultiattackPublishedStep, { kind: 'use'; mode: 'choice' }>,
        ctx,
      )
    }
    return formatUseSinglePhrase(
      step as Extract<MultiattackPublishedStep, { kind: 'use'; mode: 'single' }>,
      ctx,
    )
  }
  const _exhaustive: never = step
  return _exhaustive
}

function capitalizeSubject(monsterName: string): string {
  const subject = formatMonsterStatBlockSubject(monsterName)
  return subject.charAt(0).toUpperCase() + subject.slice(1)
}

function composePrimarySentence(
  attackFragments: readonly string[],
  mixedParts: readonly string[],
  hasNonAttack: boolean,
  monsterName: string,
): string | undefined {
  const subject = capitalizeSubject(monsterName)

  if (!hasNonAttack) {
    if (attackFragments.length === 0) return undefined
    if (attackFragments.length === 1) {
      return `${subject} makes ${attackFragments[0]}.`
    }
    return `${subject} makes ${joinNaturalList(attackFragments, { conjunction: 'and' })}.`
  }

  const leading =
    attackFragments.length > 0
      ? [`makes ${joinNaturalList(attackFragments, { conjunction: 'and' })}`]
      : []
  const body = [...leading, ...mixedParts]
  if (body.length === 0) return undefined
  return `${subject} ${joinNaturalList(body, { conjunction: 'and' })}.`
}

// fallow-ignore-next-line complexity
function formatPrimarySequence(steps: readonly unknown[], ctx: FormatContext): FormatStepResult {
  if (steps.length === 0) {
    return { ok: false, reason: MISSING_ACTION_REFERENCE }
  }

  const attackFragments: string[] = []
  const mixedParts: string[] = []
  let hasNonAttack = false
  const realizedMarkers = (): readonly string[] => [...attackFragments, ...mixedParts]

  for (const step of steps) {
    const resolved = resolvePublishedMultiattackStep(step)
    if (resolved.status === 'invalid') {
      return formatSequenceFailureWithPrefix(resolved.reason, realizedMarkers(), () =>
        composePrimarySentence(attackFragments, mixedParts, hasNonAttack, ctx.monsterName),
      )
    }

    const formatted = formatPublishedStep(resolved.step, ctx)
    if (!formatted.ok) {
      return formatSequenceFailureWithPrefix(formatted.reason, realizedMarkers(), () =>
        composePrimarySentence(attackFragments, mixedParts, hasNonAttack, ctx.monsterName),
      )
    }

    if (isMultiattackAttackGroup(resolved.step)) {
      if (hasNonAttack) {
        mixedParts.push(`makes ${formatted.phrase}`)
      } else {
        attackFragments.push(formatted.phrase)
      }
      continue
    }
    hasNonAttack = true
    mixedParts.push(formatted.phrase)
  }

  const phrase = composePrimarySentence(attackFragments, mixedParts, hasNonAttack, ctx.monsterName)
  if (!phrase) return { ok: false, reason: MISSING_ACTION_REFERENCE }
  return { ok: true, phrase }
}

function formatAlternativeSequence(
  alternative: MultiattackAlternative,
  ctx: FormatContext,
): FormatStepResult {
  const steps = alternative.steps
  if (steps.length === 0) {
    return { ok: false, reason: MISSING_ACTION_REFERENCE }
  }

  const parts: string[] = []
  let previousWasAttack = false
  for (const step of steps) {
    const resolved = resolvePublishedMultiattackStep(step)
    if (resolved.status === 'invalid') {
      return formatSequenceFailureWithPrefix(resolved.reason, parts, (realized) =>
        realized.length > 0 ? `, or it ${realized.join(' and ')}` : undefined,
      )
    }

    const formatted = formatPublishedStep(resolved.step, ctx)
    if (!formatted.ok) {
      return formatSequenceFailureWithPrefix(formatted.reason, parts, (realized) =>
        realized.length > 0 ? `, or it ${realized.join(' and ')}` : undefined,
      )
    }
    if (isMultiattackAttackGroup(resolved.step)) {
      parts.push(previousWasAttack ? formatted.phrase : `makes ${formatted.phrase}`)
      previousWasAttack = true
      continue
    }
    parts.push(formatted.phrase)
    previousWasAttack = false
  }

  let clause = `, or it ${parts.join(' and ')}`
  if (alternative.afterUsingActionId) {
    const prerequisite = referencedActionName(alternative.afterUsingActionId, ctx)
    if (!prerequisite.name) {
      return formatSequenceFailureWithPrefix(MISSING_ACTION_REFERENCE, parts, (realized) =>
        realized.length > 0 ? `, or it ${realized.join(' and ')}` : undefined,
      )
    }
    clause = `${clause} if it used ${prerequisite.name} this turn`
  }
  return { ok: true, phrase: clause }
}

export type FormatMonsterMultiattackInput = FormatContext & {
  action: MultiattackAction
  bonusActions?: readonly MonsterAction[]
}

function finishSentence(sentence: string): string {
  return sentence.endsWith('.') ? sentence : `${sentence}.`
}

export function formatMonsterMultiattackResult(
  args: FormatMonsterMultiattackInput,
): FormatMonsterMultiattackResult {
  const provider = args.magicPropertyProvider ?? (() => undefined)
  const ctx: FormatContext = {
    ...args,
    bonusActions: args.bonusActions,
    magicPropertyProvider: provider,
    spellCatalogStatus: args.spellCatalogStatus ?? (args.spellsById ? 'ready' : 'unavailable'),
  }

  const primary = formatPrimarySequence(args.action.steps ?? [], ctx)
  if (!primary.ok) {
    if (primary.partialPhrase) {
      return {
        status: 'unavailable',
        sentence: finishSentence(primary.partialPhrase),
        reason: primary.reason,
      }
    }
    return primary.reason
      ? { status: 'unavailable', reason: primary.reason }
      : { status: 'unavailable' }
  }

  let sentence = primary.phrase.replace(/\.$/, '')

  if (args.action.replacement) {
    const replacement = formatReplacementPhrase(
      args.action.replacement as MultiattackReplacement,
      ctx,
    )
    if (!replacement.ok) {
      return {
        status: 'unavailable',
        sentence: finishSentence(sentence),
        reason: replacement.reason,
      }
    }
    sentence = `${sentence}. ${replacement.phrase}`
  }

  if (args.action.alternative) {
    const alternativeParsed = multiattackAlternativePublishedSchema.safeParse(
      args.action.alternative,
    )
    if (!alternativeParsed.success) {
      return {
        status: 'unavailable',
        sentence: finishSentence(sentence),
        reason: MISSING_ACTION_REFERENCE,
      }
    }
    const alternative = formatAlternativeSequence(alternativeParsed.data, ctx)
    if (!alternative.ok) {
      const combined = alternative.partialPhrase
        ? `${sentence}${alternative.partialPhrase}`
        : sentence
      return {
        status: 'unavailable',
        sentence: finishSentence(combined),
        reason: alternative.reason,
      }
    }
    sentence = `${sentence}${alternative.phrase}`
  }

  return { status: 'ready', sentence: finishSentence(sentence) }
}

/** SRD sentence for a multiattack, using resolved action and weapon names. */
export function formatMonsterMultiattack(args: FormatMonsterMultiattackInput): string {
  const result = formatMonsterMultiattackResult(args)
  return result.status === 'ready' ? result.sentence : ''
}

function movementClause(allowance: MovementAllowance, withoutOpportunityAttacks?: true): string {
  const label = MOVEMENT_ALLOWANCE_ENTRIES[allowance].label
  const phrase = label.charAt(0).toLowerCase() + label.slice(1)
  const opportunity = withoutOpportunityAttacks ? ' without provoking Opportunity Attacks' : ''
  return `moves ${phrase}${opportunity}`
}

function referenceClause(names: readonly string[], kinds: readonly string[]): string {
  if (kinds.length > 0 && kinds.every((kind) => REFERENCE_ATTACK_KINDS.has(kind))) {
    return `makes one ${joinNaturalList(names, { conjunction: 'or' })} attack`
  }
  return `uses ${names[0] ?? ''}`
}

/** Legendary action that uses one Actions row, or one of several attacks. */
export function formatMonsterActionReference(args: {
  monsterName: string
  action: ActionReference
  actions: readonly MonsterAction[]
  equipment: readonly EquipmentInstance[]
  equipmentCatalog: CreatureEquipmentCatalog
  equipmentCatalogStatus?: MonsterActionEquipmentCatalogStatus
  magicPropertyProvider?: MagicPropertyDefinitionProvider
}): string {
  const provider = args.magicPropertyProvider ?? (() => undefined)
  const ctx: FormatContext = {
    monsterName: args.monsterName,
    actions: args.actions,
    equipment: args.equipment,
    equipmentCatalog: args.equipmentCatalog,
    equipmentCatalogStatus: args.equipmentCatalogStatus,
    magicPropertyProvider: provider,
  }
  const subject = capitalizeSubject(args.monsterName)
  const targets = args.action.actionIds.map((id) => ({
    name: referencedActionName(id, ctx).name,
    kind: args.actions.find((entry) => entry.id === id)?.kind ?? '',
  }))
  if (targets.length === 0 || targets.some((target) => !target.name)) return ''
  const clause = referenceClause(
    targets.map((target) => target.name ?? ''),
    targets.map((target) => target.kind),
  )
  const movement = args.action.movement
  if (!movement) return `${subject} ${clause}.`
  return `${subject} ${movementClause(movement.allowance, movement.withoutOpportunityAttacks)}, and it ${clause}.`
}
