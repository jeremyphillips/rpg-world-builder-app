import {
  ABILITY_ENTRIES,
  abilityModifier,
  derivedFieldReasonLabel,
  CHALLENGE_RATING_MECHANICS,
  formatProficiencyBonus,
  formatEffectEnd,
  formatSignedModifier,
  type EffectEnd,
  getAbilityCompactLabel,
  getContentTypeTerm,
  getDamageTypeLabel,
  CONDITION_TERM,
  getEffectConditionLabel,
  getWeaponModeLabel,
  getWeaponPropertyLabel,
  joinInlineMetadata,
  NEUTRAL_ABILITY_SCORE,
  resolveMonsterActionAttackProfile,
  unavailableField,
  type Ability,
  type ChallengeRating,
  type DerivedField,
  type FacingReason,
  type MonsterActionAttackProfile,
  type MonsterActionAttackRoll,
  type MonsterActionDraft,
  type ResolveMonsterActionAttackProfileInput,
} from '@rpg/contracts'

import { vocabularyFieldLabel } from '@/features/vocabulary'

import { EFFECT_NOTE_LABEL } from '../../../../lib/effects/effect-authoring-copy'
import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import {
  monsterEquipmentCatalog,
  monsterMagicPropertyProvider,
} from '../../monster-form-derivation'
import type { MonsterFormValues } from '../../monster-form-values'
import { normalizeMonsterFormValues } from '../../normalize-monster-form-values'
import { findMonsterFormActionDraft } from './monster-action-draft-lookup'
import {
  formatMonsterActionAttackPreviewConfigureHint,
  MONSTER_ACTION_ATTACK_PREVIEW_ATTACK_LABEL,
  MONSTER_ACTION_ATTACK_PREVIEW_DAMAGE_LABEL,
  MONSTER_ACTION_ATTACK_PREVIEW_EXTRA_LABEL,
  MONSTER_ACTION_ATTACK_PREVIEW_PROPERTIES_LABEL,
  MONSTER_ACTION_ATTACK_PREVIEW_RANGE_LABEL,
  MONSTER_ACTION_ATTACK_PREVIEW_REACH_LABEL,
  MONSTER_ACTION_DAMAGE_FIELD_LABEL,
  MONSTER_ATTACK_BONUS_LABEL,
  MONSTER_CHALLENGE_HEADING,
  MONSTER_EQUIPMENT_CATALOG_ERROR,
  MONSTER_LOADING_EQUIPMENT,
} from '../../monster-form-labels'

/** Complete stored dice, or an explicit flat amount. Does not invent a roll. */
function actionHasStoredDamageRoll(damage: unknown): boolean {
  if (!damage || typeof damage !== 'object') return false
  const roll = damage as { dice?: { count?: unknown; faces?: unknown }; flat?: unknown }
  const dice = roll.dice
  const diceOk =
    dice !== undefined && typeof dice.count === 'number' && typeof dice.faces === 'number'
  return diceOk || typeof roll.flat === 'number'
}

function proficiencyBonus(challengeRating: unknown): number | undefined {
  if (typeof challengeRating !== 'string') return undefined
  if (!(challengeRating in CHALLENGE_RATING_MECHANICS)) return undefined
  return CHALLENGE_RATING_MECHANICS[challengeRating as ChallengeRating].proficiencyBonus
}

function attackBonusSourceIncomplete(
  action: Extract<MonsterActionDraft, { kind: 'attack' }>,
): boolean {
  const source = action.bonusSource
  if (!source?.kind) return true
  if (source.kind === 'ability') {
    if (!source.ability) return true
    return typeof source.proficient !== 'boolean'
  }
  const casting = source.castingAbility
  if (!casting) return true
  if (casting.kind === 'ability') return !casting.ability
  if (casting.kind === 'shared') return !casting.entryId
  return true
}

function authoredAttackGoverningAbility(
  action: Extract<MonsterActionDraft, { kind: 'attack' }>,
): Ability | undefined {
  const source = action.bonusSource
  if (!source) return undefined
  if (source.kind === 'ability' && source.ability) return source.ability
  if (source.kind === 'spellcasting') {
    const casting = source.castingAbility
    if (casting?.kind === 'ability' && casting.ability) return casting.ability
  }
  return undefined
}

function authoredAttackUsesProficiencyBonus(
  action: Extract<MonsterActionDraft, { kind: 'attack' }>,
): boolean {
  const source = action.bonusSource
  if (!source) return true
  if (source.kind === 'ability') return source.proficient !== false
  return true
}

export type MonsterActionAttackPreviewGuidanceContext = {
  ctx: ContentFormCtx
  values: MonsterFormValues
  action: MonsterActionDraft
}

function weaponPreviewGuidance(
  action: Extract<MonsterActionDraft, { kind: 'weapon' }>,
  challengeBonus: number | undefined,
): string {
  const configure = formatMonsterActionAttackPreviewConfigureHint
  if (!action.equipmentEntryId) return configure(getContentTypeTerm('equipment').label)
  if (challengeBonus === undefined) return configure(MONSTER_CHALLENGE_HEADING)
  return configure(getContentTypeTerm('equipment').label)
}

function naturalWeaponPreviewGuidance(
  action: Extract<MonsterActionDraft, { kind: 'natural-weapon' }>,
  challengeBonus: number | undefined,
): string {
  const configure = formatMonsterActionAttackPreviewConfigureHint
  if (challengeBonus === undefined) return configure(MONSTER_CHALLENGE_HEADING)
  if (!actionHasStoredDamageRoll(action.damage)) return configure(MONSTER_ACTION_DAMAGE_FIELD_LABEL)
  if (action.mode !== 'melee' && action.mode !== 'ranged') return configure('Mode')
  return configure(MONSTER_ACTION_DAMAGE_FIELD_LABEL)
}

function attackPreviewGuidance(
  action: Extract<MonsterActionDraft, { kind: 'attack' }>,
  values: MonsterFormValues,
  challengeBonus: number | undefined,
): string {
  const configure = formatMonsterActionAttackPreviewConfigureHint
  if (attackBonusSourceIncomplete(action)) return configure(MONSTER_ATTACK_BONUS_LABEL)
  if (!actionHasStoredDamageRoll(action.damage)) return configure(MONSTER_ACTION_DAMAGE_FIELD_LABEL)
  if (authoredAttackUsesProficiencyBonus(action) && challengeBonus === undefined) {
    return configure(MONSTER_CHALLENGE_HEADING)
  }
  const ability = authoredAttackGoverningAbility(action)
  if (ability && typeof values.abilityScores?.[ability] !== 'number') {
    return configure(ABILITY_ENTRIES[ability].label)
  }
  return configure(MONSTER_ATTACK_BONUS_LABEL)
}

/** One actionable next step when the attack profile cannot resolve yet. */
export function resolveMonsterActionAttackPreviewGuidance({
  ctx,
  values,
  action,
}: MonsterActionAttackPreviewGuidanceContext): string {
  const configure = formatMonsterActionAttackPreviewConfigureHint
  if (ctx.equipmentCatalogStatus === 'error') return MONSTER_EQUIPMENT_CATALOG_ERROR
  if (ctx.equipmentCatalogStatus !== 'ready') return MONSTER_LOADING_EQUIPMENT

  const challengeBonus = proficiencyBonus(values.challengeRating)
  if (action.kind === 'weapon') return weaponPreviewGuidance(action, challengeBonus)
  if (action.kind === 'natural-weapon') return naturalWeaponPreviewGuidance(action, challengeBonus)
  if (action.kind === 'attack') return attackPreviewGuidance(action, values, challengeBonus)
  return configure(MONSTER_ATTACK_BONUS_LABEL)
}

function weaponPreviewReason(
  action: Extract<MonsterActionDraft, { kind: 'weapon' }>,
  challengeBonus: number | undefined,
): FacingReason {
  if (!action.equipmentEntryId) return { code: 'missing-attack-input', field: 'equipment' }
  if (challengeBonus === undefined) {
    return { code: 'missing-attack-input', field: 'challenge-rating' }
  }
  return { code: 'missing-attack-input', field: 'equipment' }
}

function naturalWeaponPreviewReason(
  action: Extract<MonsterActionDraft, { kind: 'natural-weapon' }>,
  challengeBonus: number | undefined,
): FacingReason {
  if (challengeBonus === undefined) {
    return { code: 'missing-attack-input', field: 'challenge-rating' }
  }
  if (!actionHasStoredDamageRoll(action.damage)) {
    return { code: 'missing-attack-input', field: 'damage' }
  }
  if (action.mode !== 'melee' && action.mode !== 'ranged') {
    return { code: 'missing-attack-input', field: 'mode' }
  }
  return { code: 'missing-attack-input', field: 'damage' }
}

function attackPreviewReason(
  action: Extract<MonsterActionDraft, { kind: 'attack' }>,
  values: MonsterFormValues,
  challengeBonus: number | undefined,
): FacingReason {
  if (attackBonusSourceIncomplete(action)) {
    return { code: 'missing-attack-input', field: 'attack-bonus' }
  }
  if (!actionHasStoredDamageRoll(action.damage)) {
    return { code: 'missing-attack-input', field: 'damage' }
  }
  if (authoredAttackUsesProficiencyBonus(action) && challengeBonus === undefined) {
    return { code: 'missing-attack-input', field: 'challenge-rating' }
  }
  const ability = authoredAttackGoverningAbility(action)
  if (ability && typeof values.abilityScores?.[ability] !== 'number') {
    return {
      code: 'missing-attack-input',
      field: 'ability-score',
      label: ABILITY_ENTRIES[ability].label,
    }
  }
  return { code: 'missing-attack-input', field: 'attack-bonus' }
}

export function resolveMonsterActionAttackPreviewReason({
  ctx,
  values,
  action,
}: MonsterActionAttackPreviewGuidanceContext): FacingReason {
  if (action.kind === 'weapon' && ctx.equipmentCatalogStatus === 'error') {
    return { code: 'catalog-error', catalog: 'equipment' }
  }
  if (action.kind === 'weapon' && ctx.equipmentCatalogStatus !== 'ready') {
    return { code: 'catalog-pending', catalog: 'equipment' }
  }

  const challengeBonus = proficiencyBonus(values.challengeRating)
  if (action.kind === 'weapon') return weaponPreviewReason(action, challengeBonus)
  if (action.kind === 'natural-weapon') return naturalWeaponPreviewReason(action, challengeBonus)
  if (action.kind === 'attack') return attackPreviewReason(action, values, challengeBonus)
  return { code: 'missing-attack-input', field: 'attack-bonus' }
}

export function resolveMonsterFormActionAttackProfile(
  values: MonsterFormValues,
  ctx: ContentFormCtx,
  actionId: string,
): DerivedField<MonsterActionAttackProfile> {
  if (ctx.equipmentCatalogStatus !== 'ready') return unavailableField('missing-reference')
  const action = findMonsterFormActionDraft(values, ctx, actionId)
  if (!action) return unavailableField('missing-input')
  const normalized = normalizeMonsterFormValues(values, {
    intent: 'draft',
    mode: 'create',
    armorClassRules: ctx.armorClassRules,
  })
  return resolveMonsterActionAttackProfile({
    action,
    monster: normalized as ResolveMonsterActionAttackProfileInput['monster'],
    equipmentCatalog: monsterEquipmentCatalog(ctx),
    proficiencyBonus: proficiencyBonus(normalized.challengeRating),
    magicPropertyProvider: monsterMagicPropertyProvider(ctx),
  })
}

export type MonsterActionAttackPreviewRow = {
  id: string
  label: string
  primary: string
  secondary?: string
}

export type MonsterActionAttackPreviewUnavailableContext = MonsterActionAttackPreviewGuidanceContext

export type MonsterActionAttackPreview =
  | { status: 'unavailable'; guidance: string }
  | {
      status: 'ready'
      modeCaption: string
      rows: readonly MonsterActionAttackPreviewRow[]
      /** Same sentence the published stat block prints from this profile. */
      sentence?: string
    }

function modeCaption(profile: MonsterActionAttackProfile): string {
  return profile.modes.map((mode) => getWeaponModeLabel(mode)).join(' or ')
}

function rangeLabel(range: { normal: number; long?: number }): string {
  return range.long !== undefined ? `${range.normal}/${range.long} ft` : `${range.normal} ft`
}

function governingAbilityModifier(
  profile: MonsterActionAttackProfile,
  abilityScores: Partial<Record<Ability, number>> | undefined,
): number {
  const score = abilityScores?.[profile.governingAbility] ?? NEUTRAL_ABILITY_SCORE
  return abilityModifier(score)
}

function attackRowSecondary(
  profile: MonsterActionAttackProfile,
  abilityScores: Partial<Record<Ability, number>> | undefined,
): string {
  const abilityPart = `${getAbilityCompactLabel(profile.governingAbility)} ${formatSignedModifier(
    governingAbilityModifier(profile, abilityScores),
  )}`
  if (profile.proficiencyContribution === 0) return abilityPart
  return joinInlineMetadata([abilityPart, formatProficiencyBonus(profile.proficiencyContribution)])
}

function damageRowSecondary(roll: MonsterActionAttackRoll): string {
  const typeLabel = getDamageTypeLabel(roll.damageTypeId)
  if (!roll.expression) return typeLabel
  return `(${roll.expression}) ${typeLabel}`
}

function damagePreviewRow(id: string, label: string, roll: MonsterActionAttackRoll) {
  return {
    id,
    label,
    primary: String(roll.average),
    secondary: damageRowSecondary(roll),
  }
}

function formatConditionPreviewSecondary(
  effect: Extract<MonsterActionAttackProfile['onHit'][number], { kind: 'condition' }>,
  sourceName: string | undefined,
): string | undefined {
  const parts: string[] = []
  if (effect.end) {
    parts.push(
      formatEffectEnd(effect.end as EffectEnd, {
        voice: 'monster-stat-block',
        ...(sourceName ? { sourceName } : {}),
      }),
    )
  }
  if (effect.description) parts.push(effect.description)
  if (parts.length === 0) return undefined
  return joinInlineMetadata(parts)
}

function onHitPreviewRow(
  effect: MonsterActionAttackProfile['onHit'][number],
  index: number,
  sourceName?: string,
): MonsterActionAttackPreviewRow {
  if (effect.kind === 'damage') {
    return damagePreviewRow(`on-hit-${index}`, MONSTER_ACTION_ATTACK_PREVIEW_EXTRA_LABEL, effect)
  }
  if (effect.kind === 'condition') {
    const secondary = formatConditionPreviewSecondary(effect, sourceName)
    return {
      id: `on-hit-${index}`,
      label: vocabularyFieldLabel(CONDITION_TERM),
      primary: getEffectConditionLabel(effect.conditionId),
      ...(secondary ? { secondary } : {}),
    }
  }
  return {
    id: `on-hit-${index}`,
    label: EFFECT_NOTE_LABEL,
    primary: effect.description,
  }
}

function attackDistanceRows(value: MonsterActionAttackProfile): MonsterActionAttackPreviewRow[] {
  const rows: MonsterActionAttackPreviewRow[] = []
  if (value.reach !== undefined) {
    rows.push({
      id: 'reach',
      label: MONSTER_ACTION_ATTACK_PREVIEW_REACH_LABEL,
      primary: `${value.reach} ft`,
    })
  }
  if (value.range) {
    rows.push({
      id: 'range',
      label: MONSTER_ACTION_ATTACK_PREVIEW_RANGE_LABEL,
      primary: rangeLabel(value.range),
    })
  }
  if (value.weaponProperties && value.weaponProperties.length > 0) {
    rows.push({
      id: 'properties',
      label: MONSTER_ACTION_ATTACK_PREVIEW_PROPERTIES_LABEL,
      primary: value.weaponProperties.map((id) => getWeaponPropertyLabel(id)).join(', '),
    })
  }
  for (const capability of value.unresolvedCapabilities) {
    rows.push({
      id: `capability-${capability.id}`,
      label: getWeaponPropertyLabel(capability.id),
      primary: `Unavailable (${derivedFieldReasonLabel(capability.reason)})`,
    })
  }
  return rows
}

export function buildMonsterActionAttackPreview(
  profile: DerivedField<MonsterActionAttackProfile>,
  abilityScores: Partial<Record<Ability, number>> | undefined,
  unavailableContext?: MonsterActionAttackPreviewUnavailableContext,
  sourceName?: string,
): MonsterActionAttackPreview {
  if (profile.status === 'unavailable') {
    return {
      status: 'unavailable',
      guidance: unavailableContext
        ? resolveMonsterActionAttackPreviewGuidance(unavailableContext)
        : formatMonsterActionAttackPreviewConfigureHint(MONSTER_ATTACK_BONUS_LABEL),
    }
  }

  const value = profile.value
  const rows: MonsterActionAttackPreviewRow[] = [
    {
      id: 'attack',
      label: MONSTER_ACTION_ATTACK_PREVIEW_ATTACK_LABEL,
      primary: formatSignedModifier(value.attackBonus),
      secondary: attackRowSecondary(value, abilityScores),
    },
    damagePreviewRow('damage', MONSTER_ACTION_ATTACK_PREVIEW_DAMAGE_LABEL, value.primary),
  ]

  value.onHit.forEach((effect, index) => {
    rows.push(onHitPreviewRow(effect, index, sourceName))
  })
  rows.push(...attackDistanceRows(value))

  return {
    status: 'ready',
    modeCaption: modeCaption(value),
    rows,
  }
}
