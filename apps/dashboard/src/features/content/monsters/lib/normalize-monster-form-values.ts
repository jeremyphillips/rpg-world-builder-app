import { normalizeRichTextHtml } from '@rpg/ui'
import {
  ABILITY_CALCULATION_PROFICIENCY_DEFAULT,
  completeAreaGeometry,
  normalizeMonsterSaveResolutionForLifecycle,
  protectionFromArmorClass,
  creatureWeaponProficienciesSchema,
  creatureWeaponProficiencyTargetsFromGrantSet,
  defaultCreatureTraitTemplateConfig,
  monsterActionDraftSchema,
  monsterBonusActionDraftSchema,
  omitEmptySavingThrow,
  monsterLegendaryActionDraftSchema,
  monsterReactionDraftSchema,
  isMultiattackUseClause,
  multiattackPositiveInt,
  readCreatureTraitTemplateConfig,
  type ArmorClassRules,
  type ContentValidationIntent,
  type Monster,
  type MovementSpeeds,
} from '@rpg/contracts'

import { normalizeLimitedUse } from '../../lib/forms/limited-use/normalize-limited-use'
import { monsterActionActiveKeys, monsterActionTriggerText } from './actions/monster-action-kind'
import { normalizeSavingThrowOutcomes } from './actions/save/monster-action-save-outcomes'
import { withDefaultSaveResolutionTarget } from './actions/save/monster-save-resolution-target.lib'
import { persistAuthoringRollDraft } from '../../lib/forms/mechanics/roll-form-values'

import { applyNormalizedAttackOnHitDraft } from '../../lib/forms/mechanics/normalize-attack-on-hit'
import {
  movementAlternativeFormToSchema,
  movementRecordToRows,
  movementRowsToRecordForPreview,
} from '../../lib/forms/fields/content-movement-form-fields'

import { weaponProficiencyGrantSetFromMode } from '@/lib/forms/grant-sets/weapon-proficiency-grant-mode.lib'

import {
  coerceCreatureWeaponProficienciesForForm,
  MONSTER_DEFAULT_WEAPON_PROFICIENCY_MODE,
} from './creature-details/monster-weapon-proficiencies-form.lib'
import type { ProvenanceAccumulator } from '../../lib/forms/submit/accumulate-prepared-write-provenance.lib'
import { recordArrayCompaction } from '../../lib/forms/submit/accumulate-prepared-write-provenance.lib'
import type { MonsterFormValues } from './monster-form-values'

export type MonsterNormalizeBaseline = {
  creatureFamilyIds?: readonly string[]
  classIds?: readonly string[]
  hover?: boolean
  description?: string
  experiencePointsOverride?: number
  movementAlternative?: Monster['movementAlternative']
  lair?: Monster['lair']
}

export type NormalizeMonsterFormOptions = {
  baseline?: MonsterNormalizeBaseline
  intent: ContentValidationIntent
  mode?: 'create' | 'update'
  armorClassRules?: ArmorClassRules
  /** When set, filter/compact traversals record source row identity for API issue attribution. */
  provenance?: ProvenanceAccumulator
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Drops blank strings so cleared fields are absent rather than empty. */
export function omitEmptyStrings(value: unknown): unknown {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed.length > 0 ? trimmed : undefined
  }
  if (Array.isArray(value)) {
    return value.map((entry) => omitEmptyStrings(entry))
  }
  if (!isRecord(value)) return value
  const next: Record<string, unknown> = {}
  for (const [key, entry] of Object.entries(value)) {
    const cleaned = omitEmptyStrings(entry)
    if (cleaned !== undefined) next[key] = cleaned
  }
  return next
}

function pickKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
): Record<string, unknown> {
  const next: Record<string, unknown> = {}
  for (const key of keys) {
    if (value[key] !== undefined) next[key] = value[key]
  }
  return next
}

function applyReactionTriggerDraft(
  cleaned: Record<string, unknown>,
  section: 'actions' | 'bonusActions' | 'reactions' | 'legendaryActions',
): void {
  if (section !== 'reactions') return
  const text = monsterActionTriggerText(cleaned.trigger)
  if (text) cleaned.trigger = { text }
  else delete cleaned.trigger
}

function referencedEffectIds(outcomes: readonly unknown[]): Set<string> {
  const referenced = new Set<string>()
  for (const outcome of outcomes) {
    if (!isRecord(outcome)) continue
    const lists = [outcome.effects]
    if (isRecord(outcome.repeatSave) && isRecord(outcome.repeatSave.secondFailure)) {
      lists.push(outcome.repeatSave.secondFailure.effects)
    }
    for (const list of lists) {
      if (!Array.isArray(list)) continue
      for (const entry of list) {
        if (!isRecord(entry) || entry.kind !== 'effect-reference') continue
        if (typeof entry.effectId === 'string') referenced.add(entry.effectId)
      }
    }
  }
  return referenced
}

function pruneUnreferencedDamage(effects: unknown[], referenced: ReadonlySet<string>): unknown[] {
  return effects.filter(
    (effect) =>
      !isRecord(effect) ||
      effect.kind !== 'damage' ||
      (typeof effect.id === 'string' && referenced.has(effect.id)),
  )
}

function applySaveOutcomeDraft(cleaned: Record<string, unknown>): void {
  if (cleaned.kind !== 'save' || !isRecord(cleaned.resolution)) return
  const resolution = cleaned.resolution
  if (!Array.isArray(resolution.outcomes)) return
  const outcomes = normalizeSavingThrowOutcomes(resolution.outcomes)
  resolution.outcomes = outcomes
  if (!Array.isArray(resolution.effects)) return
  resolution.effects = pruneUnreferencedDamage(resolution.effects, referencedEffectIds(outcomes))
}

function applySaveTargetDraft(cleaned: Record<string, unknown>): void {
  const withTarget = withDefaultSaveResolutionTarget(cleaned)
  if (withTarget === cleaned || !isRecord(withTarget.resolution)) return
  cleaned.resolution = withTarget.resolution
}

function applySaveResolutionLifecycleDraft(cleaned: Record<string, unknown>): void {
  if (cleaned.kind !== 'save' || !isRecord(cleaned.resolution)) return
  const familyId = typeof cleaned.familyId === 'string' ? cleaned.familyId : undefined
  cleaned.resolution = normalizeMonsterSaveResolutionForLifecycle(cleaned.resolution, familyId)
}

/** Replace a finished area with published geometry. Incomplete drafts stay for validation. */
function applyCompleteSaveAreaDraft(cleaned: Record<string, unknown>): void {
  if (!isRecord(cleaned.resolution) || cleaned.resolution.areaOfEffect === undefined) return
  const complete = completeAreaGeometry(cleaned.resolution.areaOfEffect)
  if (complete) cleaned.resolution.areaOfEffect = complete
}

const RICH_TEXT_KEYS = ['description', 'details'] as const

function applyRichTextFields(record: Record<string, unknown>): void {
  for (const key of RICH_TEXT_KEYS) {
    const value = record[key]
    if (typeof value !== 'string') continue
    const normalized = normalizeRichTextHtml(value)
    if (normalized.length > 0) record[key] = normalized
    else delete record[key]
  }
}

function applyLimitedUseDraft(cleaned: Record<string, unknown>): void {
  if (!('limitedUse' in cleaned)) return
  const limitedUse = normalizeLimitedUse(cleaned.limitedUse)
  if (limitedUse) cleaned.limitedUse = limitedUse
  else delete cleaned.limitedUse
}

function coerceSpellCastAtLevel(spell: Record<string, unknown>): void {
  if (typeof spell.castAtLevel !== 'string') return
  const level = Number(spell.castAtLevel)
  if (Number.isInteger(level)) spell.castAtLevel = level
  else delete spell.castAtLevel
}

/** Same limited-use normalizer as the action, applied to each spell row. */
function applySpellEntryDraft(cleaned: Record<string, unknown>): void {
  if (!Array.isArray(cleaned.spells)) return
  cleaned.spells = cleaned.spells.map((spell) => {
    if (!isRecord(spell)) return spell
    const next = { ...spell }
    applyLimitedUseDraft(next)
    coerceSpellCastAtLevel(next)
    return next
  })
}

function keepMultiattackLiteralTrue(record: Record<string, unknown>, key: string): void {
  if (record[key] === true) record[key] = true
  else delete record[key]
}

function filterMultiattackChoiceRows(
  rows: unknown,
  provenance: ProvenanceAccumulator | undefined,
  collectionPath: string | undefined,
): unknown[] {
  if (!Array.isArray(rows)) return []
  if (provenance && collectionPath) {
    recordArrayCompaction(provenance, collectionPath, rows.length, (index) => {
      const row = rows[index]
      if (!isRecord(row)) return false
      const actionId = row.actionId
      return typeof actionId === 'string' && actionId.trim().length > 0
    })
  }
  return rows
    .filter((row) => {
      if (!isRecord(row)) return false
      const actionId = row.actionId
      return typeof actionId === 'string' && actionId.trim().length > 0
    })
    .map((row) => {
      if (!isRecord(row)) return row
      const next = { ...row }
      if (next.spellId === '') delete next.spellId
      return next
    })
}

function normalizeMultiattackAttackGroupStep(step: Record<string, unknown>): void {
  const count = multiattackPositiveInt(step.count)
  if (count) step.count = count
  else delete step.count
}

function normalizeMultiattackUseStepRow(
  step: Record<string, unknown>,
  provenance: ProvenanceAccumulator | undefined,
  choicesPath: string | undefined,
): void {
  step.kind = 'use'
  delete step.actionIds
  if (step.mode !== 'single' && step.mode !== 'choice') step.mode = 'single'
  const count = multiattackPositiveInt(step.count)
  if (count) step.count = count
  else delete step.count
  if (step.mode !== 'choice') {
    keepMultiattackLiteralTrue(step, 'optional')
    if (step.actionId === '') delete step.actionId
  } else {
    step.choices = filterMultiattackChoiceRows(step.choices, provenance, choicesPath)
  }
  delete step.whenAvailable
}

function normalizeMultiattackDraftStep(
  step: Record<string, unknown>,
  provenance: ProvenanceAccumulator | undefined,
  choicesPath: string | undefined,
): void {
  if (!isMultiattackUseClause(step)) {
    normalizeMultiattackAttackGroupStep(step)
    return
  }
  normalizeMultiattackUseStepRow(step, provenance, choicesPath)
}

function applyMultiattackDraft(
  cleaned: Record<string, unknown>,
  provenance: ProvenanceAccumulator | undefined,
  pathPrefix: string | undefined,
): void {
  if (cleaned.kind !== 'multiattack') return

  if (Array.isArray(cleaned.steps)) {
    cleaned.steps = cleaned.steps.map((step, stepIndex) => {
      if (!isRecord(step)) return step
      const next = { ...step }
      const stepPath = pathPrefix ? `${pathPrefix}.steps.${stepIndex}` : undefined
      const choicesPath =
        stepPath && isMultiattackUseClause(next) && next.mode === 'choice'
          ? `${stepPath}.choices`
          : undefined
      normalizeMultiattackDraftStep(next, provenance, choicesPath)
      return next
    })
  }

  if (isRecord(cleaned.replacement)) {
    const replacement = { ...cleaned.replacement }
    const count = multiattackPositiveInt(replacement.count)
    if (count) replacement.count = count
    else delete replacement.count
    if (replacement.replacesActionId === '') delete replacement.replacesActionId
    const replacementChoicesPath = pathPrefix ? `${pathPrefix}.replacement.choices` : undefined
    replacement.choices = filterMultiattackChoiceRows(
      replacement.choices,
      provenance,
      replacementChoicesPath,
    )
    if (replacement.attackWord === true) replacement.attackWord = 'any'
    if (replacement.attackWord !== 'any') delete replacement.attackWord
    delete replacement.whenAvailable
    cleaned.replacement = replacement
  }

  if (isRecord(cleaned.alternative)) {
    const alternative = { ...cleaned.alternative }
    if (Array.isArray(alternative.steps)) {
      alternative.steps = alternative.steps.map((step, stepIndex) => {
        if (!isRecord(step)) return step
        const next = { ...step }
        const stepPath = pathPrefix ? `${pathPrefix}.alternative.steps.${stepIndex}` : undefined
        const choicesPath =
          stepPath && isMultiattackUseClause(next) && next.mode === 'choice'
            ? `${stepPath}.choices`
            : undefined
        normalizeMultiattackDraftStep(next, provenance, choicesPath)
        return next
      })
    }
    cleaned.alternative = alternative
  }
}

function normalizeActionMovementDraft(cleaned: Record<string, unknown>): void {
  if (!isRecord(cleaned.movement)) {
    delete cleaned.movement
    return
  }
  const allowance = cleaned.movement.allowance
  if (allowance !== 'half-speed' && allowance !== 'speed') {
    delete cleaned.movement
    return
  }
  if (cleaned.movement.withoutOpportunityAttacks !== true) {
    delete cleaned.movement.withoutOpportunityAttacks
  }
}

function applyTurnAndInvocationDraft(
  cleaned: Record<string, unknown>,
  section: 'actions' | 'bonusActions' | 'reactions' | 'legendaryActions',
): void {
  if (cleaned.kind === 'multiattack') {
    delete cleaned.onceUntilNextTurn
  } else if (cleaned.onceUntilNextTurn === true || cleaned.onceUntilNextTurn === 'true') {
    cleaned.onceUntilNextTurn = true
  } else {
    delete cleaned.onceUntilNextTurn
  }
  if (section === 'legendaryActions' && cleaned.spellInvocation === 'use-entry') {
    cleaned.spellInvocation = 'use-entry'
    if (Array.isArray(cleaned.spells)) {
      cleaned.spells = cleaned.spells.map((spell) => {
        if (!isRecord(spell)) return spell
        const next = { ...spell }
        delete next.castAtLevel
        return next
      })
    }
  } else {
    delete cleaned.spellInvocation
  }
  if (Array.isArray(cleaned.actionIds)) {
    cleaned.actionIds = cleaned.actionIds.filter((id) => typeof id === 'string' && id.length > 0)
  }
  normalizeActionMovementDraft(cleaned)
}

function stabilizeDraftActionKeys(
  active: Record<string, unknown>,
  schema:
    | typeof monsterActionDraftSchema
    | typeof monsterBonusActionDraftSchema
    | typeof monsterReactionDraftSchema
    | typeof monsterLegendaryActionDraftSchema,
): unknown {
  const parsed = schema.safeParse(active)
  if (!parsed.success) return active
  const parsedRecord = parsed.data as Record<string, unknown>
  const stable: Record<string, unknown> = {}
  for (const key of Object.keys(active)) {
    if (parsedRecord[key] !== undefined) stable[key] = parsedRecord[key]
  }
  return stable
}

function omitTakeActionsCombination(
  cleaned: Record<string, unknown>,
  intent: ContentValidationIntent,
): void {
  if (intent !== 'publish') return
  if (cleaned.kind !== 'take-actions') return
  const selected = Array.isArray(cleaned.standardActions) ? cleaned.standardActions : []
  if (selected.length < 2) delete cleaned.combination
}

const MONSTER_TRAIT_ROLL_FIELD_NAMES = ['damageRoll', 'objectEndDamage'] as const

function applyPersistedAuthoringRollField(
  target: Record<string, unknown>,
  field: string,
  options?: { keepEmptyObject?: boolean },
): void {
  if (!(field in target)) return
  const persisted = persistAuthoringRollDraft(target[field], options)
  if (persisted === undefined) delete target[field]
  else target[field] = persisted
}

function normalizeWeaponActionDamage(cleaned: Record<string, unknown>): void {
  if (cleaned.kind === 'weapon' && isRecord(cleaned.damage)) {
    const persisted = persistAuthoringRollDraft(cleaned.damage, { keepEmptyObject: true })
    if (persisted === undefined) delete cleaned.damage
    else cleaned.damage = persisted
  }
}

function omitEmptySavingThrowField(cleaned: Record<string, unknown>): void {
  if (!('savingThrow' in cleaned)) return
  const savingThrow = omitEmptySavingThrow(cleaned.savingThrow)
  if (savingThrow === undefined) delete cleaned.savingThrow
  else cleaned.savingThrow = savingThrow
}

function draftSchemaForSection(
  section: 'actions' | 'bonusActions' | 'reactions' | 'legendaryActions',
) {
  if (section === 'reactions') return monsterReactionDraftSchema
  if (section === 'legendaryActions') return monsterLegendaryActionDraftSchema
  if (section === 'bonusActions') return monsterBonusActionDraftSchema
  return monsterActionDraftSchema
}

function coerceCastingAbilityToReference(
  castingAbility: unknown,
): Record<string, unknown> | undefined {
  if (!isRecord(castingAbility)) return undefined
  if (castingAbility.kind === 'ability' && typeof castingAbility.ability === 'string') {
    return { kind: 'ability', ability: castingAbility.ability }
  }
  if (castingAbility.kind === 'shared' && typeof castingAbility.entryId === 'string') {
    return { kind: 'shared', entryId: castingAbility.entryId }
  }
  return undefined
}

function normalizeBonusSourceDraft(bonusSource: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = { ...bonusSource }
  if (typeof next.kind === 'string') {
    if (next.kind === 'spellcasting') {
      const reference = coerceCastingAbilityToReference(next.castingAbility)
      if (reference) next.reference = reference
      next.proficient = typeof next.proficient === 'boolean' ? next.proficient : true
    } else if (next.kind === 'ability' && typeof next.ability === 'string') {
      next.reference = { kind: 'ability', ability: next.ability }
    }
    delete next.kind
    delete next.ability
    delete next.castingAbility
  }
  if (isRecord(next.reference) && typeof next.proficient !== 'boolean') {
    next.proficient = ABILITY_CALCULATION_PROFICIENCY_DEFAULT
  }
  return next
}

function pruneInactiveSaveDcSource(source: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = { ...source }
  if (next.kind === 'fixed') {
    delete next.reference
    delete next.proficient
    delete next.castingAbility
    delete next.ability
    return next
  }
  if (next.kind === 'ability') {
    delete next.dc
    delete next.castingAbility
    delete next.ability
    return next
  }
  delete next.reference
  delete next.proficient
  delete next.castingAbility
  delete next.ability
  return next
}

function normalizeSaveMethodDcSourceDraft(
  source: Record<string, unknown>,
): Record<string, unknown> {
  const next = { ...source }
  if (next.kind === 'spellcasting') {
    next.kind = 'ability'
    const reference = coerceCastingAbilityToReference(next.castingAbility)
    if (reference) next.reference = reference
    if (typeof next.proficient !== 'boolean') next.proficient = true
    delete next.castingAbility
    delete next.ability
  } else if (next.kind === 'ability') {
    if (!isRecord(next.reference) && typeof next.ability === 'string') {
      next.reference = { kind: 'ability', ability: next.ability }
      delete next.ability
    }
    if (isRecord(next.reference) && typeof next.proficient !== 'boolean') {
      next.proficient = ABILITY_CALCULATION_PROFICIENCY_DEFAULT
    }
  }
  return pruneInactiveSaveDcSource(next)
}

function normalizeSaveMethodDcSource(cleaned: Record<string, unknown>): void {
  if (cleaned.kind !== 'save' || !isRecord(cleaned.resolution)) return
  const method = cleaned.resolution.method
  if (!isRecord(method) || method.kind !== 'saving-throw' || !isRecord(method.dcSource)) return
  method.dcSource = normalizeSaveMethodDcSourceDraft(method.dcSource)
}

function normalizeTraitSaveDcSource(trait: Record<string, unknown>): void {
  const save = trait.save
  if (!isRecord(save) || !isRecord(save.method) || save.method.kind !== 'saving-throw') return
  const dcSource = save.method.dcSource
  if (!isRecord(dcSource)) return
  save.method = {
    ...save.method,
    dcSource: normalizeSaveMethodDcSourceDraft(dcSource),
  }
}

function applyAbilitySourceProficiencyDefault(cleaned: Record<string, unknown>): void {
  if (isRecord(cleaned.bonusSource)) {
    cleaned.bonusSource = normalizeBonusSourceDraft(cleaned.bonusSource)
  }
  const savingThrow = cleaned.savingThrow
  if (
    isRecord(savingThrow) &&
    isRecord(savingThrow.method) &&
    isRecord(savingThrow.method.dcSource)
  ) {
    savingThrow.method = {
      ...savingThrow.method,
      dcSource: normalizeSaveMethodDcSourceDraft(savingThrow.method.dcSource),
    }
  }
  normalizeSaveMethodDcSource(cleaned)
}

/** Moves legacy row-level save `dcSource` onto `resolution.method` for in-flight forms. */
function migrateMonsterSaveDcSourceToMethod(cleaned: Record<string, unknown>): void {
  if (cleaned.kind !== 'save' || !isRecord(cleaned.dcSource)) return
  const legacy = cleaned.dcSource
  delete cleaned.dcSource
  if (!isRecord(cleaned.resolution)) return
  const method = isRecord(cleaned.resolution.method) ? cleaned.resolution.method : {}
  if (method.kind !== 'saving-throw' || method.dcSource != null) return
  cleaned.resolution = {
    ...cleaned.resolution,
    method: { ...method, dcSource: legacy },
  }
}

function normalizeAction(
  action: unknown,
  section: 'actions' | 'bonusActions' | 'reactions' | 'legendaryActions',
  intent: ContentValidationIntent,
  pathPrefix: string | undefined,
  provenance: ProvenanceAccumulator | undefined,
): unknown {
  if (!isRecord(action)) return action
  const cleaned = omitEmptyStrings(action)
  if (!isRecord(cleaned)) return cleaned
  applyRichTextFields(cleaned)
  const effectsPath = pathPrefix ? `${pathPrefix}.onHit.effects` : undefined
  applyNormalizedAttackOnHitDraft(cleaned, { provenance, effectsPath })
  applyReactionTriggerDraft(cleaned, section)
  applyTurnAndInvocationDraft(cleaned, section)
  applyMultiattackDraft(cleaned, provenance, pathPrefix)
  applyLimitedUseDraft(cleaned)
  if (cleaned.kind === 'shape-shift' && typeof cleaned.prerequisite === 'string') {
    const prerequisite = normalizePrerequisite(cleaned.prerequisite)
    if (prerequisite) cleaned.prerequisite = prerequisite
    else delete cleaned.prerequisite
  }
  applySpellEntryDraft(cleaned)
  omitTakeActionsCombination(cleaned, intent)
  normalizeWeaponActionDamage(cleaned)
  applySaveOutcomeDraft(cleaned)
  applySaveTargetDraft(cleaned)
  applySaveResolutionLifecycleDraft(cleaned)
  applyCompleteSaveAreaDraft(cleaned)
  migrateMonsterSaveDcSourceToMethod(cleaned)
  omitEmptySavingThrowField(cleaned)
  applyAbilitySourceProficiencyDefault(cleaned)
  const keys =
    typeof cleaned.kind === 'string' ? monsterActionActiveKeys(cleaned.kind, section) : []
  const active = keys.length > 0 ? pickKeys(cleaned, keys) : cleaned
  return stabilizeDraftActionKeys(active, draftSchemaForSection(section))
}

function normalizeArmorClass(
  armorClass: MonsterFormValues['armorClass'],
  rules: ArmorClassRules | undefined,
): Record<string, unknown> {
  const next: Record<string, unknown> = {}
  if (typeof armorClass.naturalArmorBonus === 'number' && armorClass.naturalArmorBonus > 0) {
    next.naturalArmorBonus = armorClass.naturalArmorBonus
  }
  if (armorClass.useFixedAc && typeof armorClass.fixedValue === 'number' && rules) {
    next.fixedAcOffset = protectionFromArmorClass(rules, armorClass.fixedValue)
  }
  return next
}

function normalizeHitPoints(hitPoints: MonsterFormValues['hitPoints']): Record<string, unknown> {
  if (hitPoints.kind === 'hit-dice') {
    const count = hitPoints.count
    if (!Number.isInteger(count) || count < 1) {
      return { kind: 'hit-dice' }
    }
    return { kind: 'hit-dice', count }
  }
  const next: Record<string, unknown> = { kind: 'fixed' }
  if (hitPoints.average !== undefined) next.average = hitPoints.average
  return next
}

function dedupeSkillProficiencies(
  skills: MonsterFormValues['proficiencies']['skills'],
  provenance: ProvenanceAccumulator | undefined,
): MonsterFormValues['proficiencies']['skills'] {
  if (provenance) {
    recordArrayCompaction(provenance, 'proficiencies.skills', skills.length, (index) => {
      const skill = skills[index]!.skill
      const first = skills.findIndex((row) => row.skill === skill)
      return first === index
    })
  }
  const seen = new Set<string>()
  const next: MonsterFormValues['proficiencies']['skills'] = []
  for (const row of skills) {
    if (seen.has(row.skill)) continue
    seen.add(row.skill)
    next.push(row)
  }
  return next
}

function normalizeLanguageProficiencies(
  languages: MonsterFormValues['proficiencies']['languages'],
): MonsterFormValues['proficiencies']['languages'] {
  const seen = new Set<string>()
  const next: MonsterFormValues['proficiencies']['languages'] = []
  for (const row of languages ?? []) {
    if (seen.has(row.language)) continue
    seen.add(row.language)
    if (row.speaks === false) {
      next.push({ language: row.language, speaks: false })
    } else {
      next.push({ language: row.language })
    }
  }
  return next
}

function normalizeProficiencies(
  proficiencies: MonsterFormValues['proficiencies'],
  weaponProficiencyMode: MonsterFormValues['weaponProficiencyMode'],
  provenance: ProvenanceAccumulator | undefined,
): Record<string, unknown> {
  const coercedWeapons = coerceCreatureWeaponProficienciesForForm(proficiencies.weapons)
  const grantSet = weaponProficiencyGrantSetFromMode(
    weaponProficiencyMode ?? MONSTER_DEFAULT_WEAPON_PROFICIENCY_MODE,
    coercedWeapons,
  )
  const weapons = creatureWeaponProficiencyTargetsFromGrantSet(
    creatureWeaponProficienciesSchema.parse(grantSet),
  )
  return {
    ...proficiencies,
    skills: dedupeSkillProficiencies(proficiencies.skills ?? [], provenance),
    languages: normalizeLanguageProficiencies(proficiencies.languages),
    weapons,
  }
}

function normalizeCommunication(
  communication: MonsterFormValues['communication'],
): Record<string, unknown> {
  const cleaned = omitEmptyStrings(communication)
  if (!isRecord(cleaned)) return {}
  if (typeof cleaned.telepathy === 'number') return { telepathy: cleaned.telepathy }
  return {}
}

function pruneMonsterTemplateTraitConfig(trait: Record<string, unknown>): Record<string, unknown> {
  if (trait.kind !== 'template' || typeof trait.templateId !== 'string') return trait
  if (!Object.hasOwn(trait, 'config')) return trait

  const read = readCreatureTraitTemplateConfig(trait.templateId, trait.config)
  if (!read) {
    const { config: _removed, ...rest } = trait
    return rest
  }

  const defaults = defaultCreatureTraitTemplateConfig(trait.templateId)
  const normalizedConfig = read.config as Record<string, unknown>
  if (
    defaults === undefined &&
    typeof trait.config === 'object' &&
    trait.config !== null &&
    Object.keys(trait.config as object).length === 0
  ) {
    const { config: _removed, ...rest } = trait
    return rest
  }
  if (defaults !== undefined && JSON.stringify(normalizedConfig) === JSON.stringify(defaults)) {
    const { config: _removed, ...rest } = trait
    return rest
  }

  return { ...trait, config: normalizedConfig }
}

function normalizeMonsterTraitDraftRow(trait: Record<string, unknown>): Record<string, unknown> {
  applyRichTextFields(trait)
  for (const field of MONSTER_TRAIT_ROLL_FIELD_NAMES) {
    applyPersistedAuthoringRollField(trait, field)
  }
  if ('savingThrow' in trait) {
    const savingThrow = omitEmptySavingThrow(trait.savingThrow)
    if (savingThrow === undefined) delete trait.savingThrow
    else trait.savingThrow = savingThrow
  }
  if (typeof trait.nameOverride === 'string') {
    const trimmed = trait.nameOverride.trim()
    if (trimmed.length === 0) delete trait.nameOverride
    else trait.nameOverride = trimmed
  }
  if (trait.definitionId === 'death-burst') {
    if (!Object.hasOwn(trait, 'save')) {
      for (const legacyKey of [
        'saveAbility',
        'dc',
        'emanationFeet',
        'areaOfEffect',
        'effects',
        'outcomes',
      ] as const) {
        delete trait[legacyKey]
      }
    } else if (trait.save === undefined || trait.save === null) {
      delete trait.save
    } else if (isRecord(trait.save)) {
      trait.save = normalizeMonsterSaveResolutionForLifecycle(trait.save, 'death-burst') as Record<
        string,
        unknown
      >
      normalizeTraitSaveDcSource(trait)
      if (isRecord(trait.save) && trait.save.areaOfEffect !== undefined) {
        const complete = completeAreaGeometry(trait.save.areaOfEffect)
        if (complete) trait.save.areaOfEffect = complete
      }
    }
  }
  return pruneMonsterTemplateTraitConfig(trait)
}

function normalizeTraitRichText(value: unknown): unknown {
  if (!Array.isArray(value)) return value
  return value.map((trait) => {
    if (!isRecord(trait)) return trait
    return normalizeMonsterTraitDraftRow(trait)
  })
}

/**
 * Single serializer for monster preview and save.
 * Inactive AC, HP, and action-kind fields are dropped. Empty strings are absent.
 * Update payloads send `null` only for clearable keys the baseline actually had.
 */
function normalizedLegendaryBlock(
  values: MonsterFormValues,
  intent: ContentValidationIntent,
  provenance: ProvenanceAccumulator | undefined,
): Record<string, unknown> | undefined {
  const block = values.legendaryActions
  const actions = (block?.actions ?? []).map((action, index) =>
    normalizeAction(
      action,
      'legendaryActions',
      intent,
      `legendaryActions.actions.${index}`,
      provenance,
    ),
  )
  if (actions.length === 0) return undefined
  const normalized: Record<string, unknown> = { actions }
  const uses = block?.uses
  if (uses && typeof uses === 'object') {
    const count: Record<string, number> = {}
    if (typeof uses.normal === 'number') count.normal = uses.normal
    if (typeof uses.inLair === 'number') count.inLair = uses.inLair
    if (Object.keys(count).length > 0) normalized.uses = count
  }
  return normalized
}

function normalizedActionSections(
  values: MonsterFormValues,
  intent: ContentValidationIntent,
  provenance: ProvenanceAccumulator | undefined,
): Record<string, unknown> {
  const legendaryActions = normalizedLegendaryBlock(values, intent, provenance)
  return {
    actions: (values.actions ?? []).map((action, index) =>
      normalizeAction(action, 'actions', intent, `actions.${index}`, provenance),
    ),
    bonusActions: (values.bonusActions ?? []).map((action, index) =>
      normalizeAction(action, 'bonusActions', intent, `bonusActions.${index}`, provenance),
    ),
    reactions: (values.reactions ?? []).map((action, index) =>
      normalizeAction(action, 'reactions', intent, `reactions.${index}`, provenance),
    ),
    ...(legendaryActions ? { legendaryActions } : {}),
  }
}

function isUsableMonsterForms(
  forms: MonsterFormValues['forms'],
): forms is NonNullable<MonsterFormValues['forms']> {
  return (
    forms != null &&
    typeof forms.profileFormId === 'string' &&
    forms.profileFormId.length > 0 &&
    forms.trueForm != null &&
    Array.isArray(forms.definedForms)
  )
}

function normalizeLair(lair: MonsterFormValues['lair']): Record<string, unknown> | undefined {
  if (lair?.enabled !== true) return undefined
  const normalized: Record<string, unknown> = { enabled: true }
  if (lair.experience) {
    const experience: Record<string, unknown> = { mode: lair.experience.mode }
    if (lair.experience.mode === 'custom' && lair.experience.value !== undefined) {
      experience.value = lair.experience.value
    }
    normalized.experience = experience
  }
  return normalized
}

function normalizedMonsterCore(
  values: MonsterFormValues,
  options: NormalizeMonsterFormOptions,
  movement: Record<string, number>,
  provenance: ProvenanceAccumulator | undefined,
): Record<string, unknown> {
  const lair = normalizeLair(values.lair)
  return {
    name: typeof values.name === 'string' ? values.name : '',
    sizes: values.sizes,
    creatureType: values.creatureType,
    ...(values.creatureFamilyIds?.length ? { creatureFamilyIds: values.creatureFamilyIds } : {}),
    ...(values.classIds?.length ? { classIds: values.classIds } : {}),
    alignment: values.alignment,
    abilityScores: values.abilityScores,
    armorClass: normalizeArmorClass(values.armorClass, options.armorClassRules),
    hitPoints: normalizeHitPoints(values.hitPoints),
    movement,
    ...(() => {
      const movementAlternative = movementAlternativeFormToSchema(values.movementAlternative)
      return movementAlternative ? { movementAlternative } : {}
    })(),
    senses: values.senses ?? [],
    communication: normalizeCommunication(values.communication),
    proficiencies: normalizeProficiencies(
      values.proficiencies,
      values.weaponProficiencyMode ?? MONSTER_DEFAULT_WEAPON_PROFICIENCY_MODE,
      provenance,
    ),
    defenses: values.defenses,
    equipment: values.equipment,
    traits: normalizeTraitRichText(omitEmptyStrings(values.traits)),
    ...(isUsableMonsterForms(values.forms) ? { forms: normalizeMonsterForms(values.forms) } : {}),
    ...normalizedActionSections(values, options.intent, provenance),
    ...(lair ? { lair } : {}),
  }
}

function movementRowsForNormalize(movement: unknown) {
  if (Array.isArray(movement)) return movement
  if (movement && typeof movement === 'object') {
    return movementRecordToRows(movement as MovementSpeeds)
  }
  return []
}

export function normalizeMonsterFormValues(
  values: MonsterFormValues,
  options: NormalizeMonsterFormOptions,
): Record<string, unknown> {
  const movementRecord = movementRowsToRecordForPreview(movementRowsForNormalize(values.movement))
  const hasFly = typeof movementRecord.fly === 'number'
  const challengeRating = values.challengeRating
  const provenance = options.provenance

  const normalized = normalizedMonsterCore(values, options, movementRecord, provenance)

  applyOptionalScalars(normalized, values, challengeRating, hasFly)
  if (options.mode === 'update' && options.baseline) {
    applyClearableNulls(normalized, options.baseline, hasFly)
  }

  return omitEmptyStrings(normalized) as Record<string, unknown>
}

/**
 * Draft normalization read as a monster for stat-block derivation and prose previews.
 * Draft intent may omit required fields; derivation callers already tolerate that.
 */
export function normalizeMonsterDraftForPreview(
  values: MonsterFormValues,
  options: NormalizeMonsterFormOptions,
): Monster {
  return normalizeMonsterFormValues(values, options) as Monster
}

function normalizePrerequisite(value: string): string {
  return value
    .trim()
    .replace(/[,.]+$/u, '')
    .trim()
}

// fallow-ignore-next-line complexity
function normalizeDefinedFormOverride(
  entry: Record<string, unknown>,
): Record<string, unknown> | undefined {
  const overrides = isRecord(entry.overrides) ? { ...entry.overrides } : {}
  if (entry.speechRestricted === true) overrides.canSpeak = false
  else delete overrides.canSpeak
  const movementBundle = isRecord(entry.movementOverride) ? entry.movementOverride : undefined
  const legacyRows = Array.isArray(entry.movementOverrideRows)
    ? (entry.movementOverrideRows as Parameters<typeof movementRowsToRecordForPreview>[0])
    : undefined
  const rows = Array.isArray(movementBundle?.rows) ? movementBundle.rows : legacyRows
  const overrideHover =
    movementBundle?.hover === true || entry.movementOverrideHover === true ? true : undefined
  if (rows) {
    const speeds = movementRowsToRecordForPreview(
      rows as Parameters<typeof movementRowsToRecordForPreview>[0],
    )
    if (Object.keys(speeds).length > 0) {
      overrides.movement = {
        speeds,
        ...(overrideHover && speeds.fly !== undefined ? { hover: true } : {}),
      }
    } else {
      delete overrides.movement
    }
  }
  delete entry.speechRestricted
  delete entry.movementOverride
  delete entry.movementOverrideRows
  delete entry.movementOverrideHover
  return Object.keys(overrides).length > 0 ? overrides : undefined
}

function normalizeMonsterForms(forms: NonNullable<MonsterFormValues['forms']>) {
  const cleaned = omitEmptyStrings(forms)
  if (!isRecord(cleaned)) return cleaned
  const shape = cleaned
  const definedForms = Array.isArray(shape.definedForms) ? shape.definedForms : []
  return {
    ...shape,
    definedForms: definedForms.map((entry) => {
      if (!isRecord(entry)) return entry
      const overrides = normalizeDefinedFormOverride(entry)
      return {
        ...entry,
        ...(overrides ? { overrides } : {}),
      }
    }),
  }
}

function applyOptionalScalars(
  normalized: Record<string, unknown>,
  values: MonsterFormValues,
  challengeRating: MonsterFormValues['challengeRating'],
  hasFly: boolean,
): void {
  if (challengeRating) normalized.challengeRating = challengeRating
  if (hasFly && values.hover !== undefined) normalized.hover = values.hover
  if (typeof values.description === 'string' && values.description.trim()) {
    normalized.description = values.description.trim()
  }
  if (challengeRating === '0' && values.experiencePointsOverride === 0) {
    normalized.experiencePointsOverride = 0
  }
}

function tombstoneClearableKey(
  normalized: Record<string, unknown>,
  key: string,
  baselineValue: unknown,
  shouldTombstone = true,
): void {
  if (baselineValue !== undefined && shouldTombstone && normalized[key] === undefined) {
    normalized[key] = null
  }
}

function applyClearableNulls(
  normalized: Record<string, unknown>,
  baseline: NonNullable<NormalizeMonsterFormOptions['baseline']>,
  hasFly: boolean,
): void {
  tombstoneClearableKey(normalized, 'creatureFamilyIds', baseline.creatureFamilyIds)
  tombstoneClearableKey(normalized, 'classIds', baseline.classIds)
  tombstoneClearableKey(normalized, 'description', baseline.description)
  tombstoneClearableKey(normalized, 'hover', baseline.hover, !hasFly)
  tombstoneClearableKey(normalized, 'experiencePointsOverride', baseline.experiencePointsOverride)
  tombstoneClearableKey(normalized, 'lair', baseline.lair)
  tombstoneClearableKey(normalized, 'movementAlternative', baseline.movementAlternative)
}
