/**
 * RETIRED — do not import from production code.
 *
 * Lossy flat `GrantRowForm` ↔ `GrantGroups` converter retained only for historical
 * regression documentation. Authoring uses `persistedGrantGroupField` and
 * `persistedGrantGroupsFormSchema` (atomic `ContentGrant` rows in form state).
 *
 * Known losses: `languageChoice` grants dropped; multi-language rows split on round-trip.
 */

import type {
  Ability,
  ContentGrant,
  CreatureEffectCircumstance,
  CreatureRollTarget,
  DamageTypeId,
  GrantGroup,
  GrantGroups,
  GrantUnlock,
  MovementBonusFeet,
  MovementSpeedFeet,
  SenseId,
} from '@rpg/contracts'
import {
  createGrantRowId,
  featChoiceGrantSchema,
  flattenGrantGroups,
  grantRowIdSchema,
  normalizeGrantGroups,
} from '@rpg/contracts'

import {
  formFieldsFromLimitedUse,
  limitedUseFromForm,
} from '../../../mechanics/effects/limited-use/limited-use-form.lib'
import {
  type GrantRowForm,
  type GrantRowType,
  GRANT_DEFAULT_UNLOCK_LEVEL,
} from '../../grant-form-schema'
import type { EquipmentGrantItemForm } from '../../equipment/equipment-grant-form-fields'
import {
  equipmentGrantFromFormRow,
  equipmentGrantToFormRow,
} from '../../equipment/equipment-grant-form-values'
import type {
  ArmorTrainingItemForm,
  SkillProficiencyItemForm,
  ToolProficiencyItemForm,
  WeaponProficiencyItemForm,
} from '../../proficiency/proficiency-grant-form-fields'
import {
  armorTrainingGrantFromFormRow,
  armorTrainingGrantToFormRow,
  skillProficiencyGrantFromFormRow,
  skillProficiencyGrantToFormRow,
  toolProficiencyGrantFromFormRow,
  toolProficiencyGrantToFormRow,
  weaponProficiencyGrantFromFormRow,
  weaponProficiencyGrantToFormRow,
} from '../../proficiency/proficiency-grant-form-values'

// ---------------------------------------------------------------------------
// Empty row factory
// ---------------------------------------------------------------------------

function grantIdFromRow(row: GrantRowForm): string {
  if (row.id && grantRowIdSchema.safeParse(row.id).success) return row.id
  return createGrantRowId()
}

function emptyGrantRow(grantType: GrantRowType): GrantRowForm {
  return {
    id: createGrantRowId(),
    grantType,
    unlockLevel: GRANT_DEFAULT_UNLOCK_LEVEL,
    resistances: [],
    damageType: [],
    senseType: undefined,
    senseRange: undefined,
    movementMode: undefined,
    movementOperation: undefined,
    movementFeet: undefined,
    movementMatchMode: undefined,
    language: undefined,
    spellAbility: undefined,
    spellAvailability: false,
    spellCastingEnabled: false,
    spellUseLimit: 'at-will',
    spellUseCountKind: undefined,
    spellUseCount: undefined,
    spellMinimumRest: undefined,
    spellAllowsSlotCasting: false,
    spellIds: [],
    featCategory: undefined,
    featChoose: 1,
    featAllowAnyQualifying: false,
    featReplaceable: false,
    featRecommendedIds: [],
  }
}

function formUnlockLevel(unlockLevel?: number): GrantRowForm['unlockLevel'] {
  return unlockLevel ?? GRANT_DEFAULT_UNLOCK_LEVEL
}

function unlockLevelGroupKey(unlockLevel: GrantRowForm['unlockLevel']): number | undefined {
  if (unlockLevel === undefined || unlockLevel === GRANT_DEFAULT_UNLOCK_LEVEL) {
    return undefined
  }
  return typeof unlockLevel === 'number' ? unlockLevel : Number(unlockLevel)
}

// ---------------------------------------------------------------------------
// Atomic ContentGrant → GrantRowForm (one grant may produce multiple rows)
// ---------------------------------------------------------------------------

function grantRows(
  grantType: GrantRowType,
  unlockLevel: number | undefined,
  values: Partial<GrantRowForm>,
): GrantRowForm[] {
  return [{ ...emptyGrantRow(grantType), unlockLevel: formUnlockLevel(unlockLevel), ...values }]
}

type ContentGrantRowsConverter<K extends ContentGrant['kind']> = (
  grant: Extract<ContentGrant, { kind: K }>,
  unlockLevel?: number,
) => GrantRowForm[]

// Null entries are outside this editor, such as campaign language choices.
const CONTENT_GRANT_TO_FORM_ROWS = {
  sense: (grant, unlockLevel) =>
    grantRows('senses', unlockLevel, {
      id: grant.id,
      senseType: grant.type,
      senseRange: grant.range,
    }),
  resistances: (grant, unlockLevel) =>
    grantRows('resistances', unlockLevel, { id: grant.id, resistances: grant.damageTypes }),
  damageType: (grant, unlockLevel) =>
    grantRows('damageType', unlockLevel, { id: grant.id, damageType: grant.damageTypes }),
  movement: (grant, unlockLevel) => {
    const base = {
      movementMode: grant.mode,
      movementOperation: grant.operation,
    }
    if (grant.operation === 'match') {
      return grantRows('movement', unlockLevel, {
        id: grant.id,
        ...base,
        movementMatchMode: grant.matchMode,
      })
    }
    return grantRows('movement', unlockLevel, {
      id: grant.id,
      ...base,
      movementFeet: grant.feet,
    })
  },
  weaponProficiency: (grant, unlockLevel) => [
    {
      id: grant.id,
      grantType: 'weaponProficiency',
      unlockLevel: formUnlockLevel(unlockLevel),
      ...weaponProficiencyGrantToFormRow(grant.grant),
    },
  ],
  toolProficiency: (grant, unlockLevel) => [
    {
      id: grant.id,
      grantType: 'toolProficiency',
      unlockLevel: formUnlockLevel(unlockLevel),
      ...toolProficiencyGrantToFormRow(grant.grant),
    },
  ],
  skillProficiency: (grant, unlockLevel) => [
    {
      id: grant.id,
      grantType: 'skillProficiency',
      unlockLevel: formUnlockLevel(unlockLevel),
      ...skillProficiencyGrantToFormRow(grant.grant),
    },
  ],
  armorTraining: (grant, unlockLevel) => [
    {
      id: grant.id,
      grantType: 'armorTraining',
      unlockLevel: formUnlockLevel(unlockLevel),
      ...armorTrainingGrantToFormRow(grant.grant),
    },
  ],
  languages: (grant, unlockLevel) =>
    grant.languageIds.map((languageId, index) => ({
      ...emptyGrantRow('languages'),
      id: index === 0 ? grant.id : createGrantRowId(),
      unlockLevel: formUnlockLevel(unlockLevel),
      language: languageId,
    })),
  featChoice: (grant, unlockLevel) =>
    grantRows('featChoice', unlockLevel, {
      id: grant.id,
      featCategory: grant.category,
      featChoose: grant.choose,
      featAllowAnyQualifying: grant.allowAnyQualifying ?? false,
      featReplaceable: grant.replaceable ?? false,
      featRecommendedIds: grant.recommendedFeatIds ?? [],
    }),
  equipment: (grant, unlockLevel) => [
    {
      id: grant.id,
      grantType: 'equipment',
      unlockLevel: formUnlockLevel(unlockLevel),
      ...equipmentGrantToFormRow(grant.grant),
    },
  ],
  spells: (grant, unlockLevel) =>
    grantRows('spells', unlockLevel, {
      id: grant.id,
      spellAbility: grant.ability,
      spellAvailability: grant.availability === 'always_prepared',
      spellCastingEnabled: grant.casting !== undefined,
      ...(grant.casting ? formFieldsFromLimitedUse(grant.casting.limitedUse) : {}),
      spellAllowsSlotCasting: grant.casting?.allowsSlotCasting ?? false,
      spellIds: grant.spellIds,
    }),
  languageChoice: null,
  rollAdjustment: (grant, unlockLevel) => {
    const abilityCheck = grant.rolls.find((roll) => roll.kind === 'ability-check')
    return grantRows('rollAdjustment', unlockLevel, {
      id: grant.id,
      rollMode: grant.mode,
      rollTargets: grant.rolls.map((roll) => roll.kind),
      rollCheckAbility: abilityCheck?.ability,
      rollSkillId: abilityCheck?.skillId,
      circumstanceKind: grant.circumstance?.kind,
      circumstanceConditionId:
        grant.circumstance?.kind === 'vs-condition' ? grant.circumstance.conditionId : undefined,
    })
  },
  saveOutcomeOverride: (grant, unlockLevel) =>
    grantRows('saveOutcomeOverride', unlockLevel, {
      id: grant.id,
      saveOutcomeUses:
        grant.limitedUse.count.kind === 'fixed' ? grant.limitedUse.count.value : undefined,
      saveOutcomeRest: grant.limitedUse.recovery.minimumRest,
    }),
} satisfies { [K in ContentGrant['kind']]: ContentGrantRowsConverter<K> | null }

/**
 * Converts a single atomic `ContentGrant` into one or more flat grant row form
 * values, stamping the group's `unlockLevel` onto each row.
 *
 * `languages` grants expand into one row per language ID to preserve the
 * single-language-per-row authoring UX.
 */
function contentGrantToFormRows(grant: ContentGrant, unlockLevel?: number): GrantRowForm[] {
  const convert = CONTENT_GRANT_TO_FORM_ROWS[grant.kind] as ContentGrantRowsConverter<
    ContentGrant['kind']
  > | null
  return convert ? convert(grant, unlockLevel) : []
}

// ---------------------------------------------------------------------------
// GrantRowForm → atomic ContentGrant (one row → one grant or nothing)
// ---------------------------------------------------------------------------

type GrantWithoutRowId = ContentGrant extends infer Grant
  ? Grant extends unknown
    ? Omit<Grant, 'id'>
    : never
  : never

function weaponProficiencyToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  if (!row.proficiencySource) return undefined
  return {
    kind: 'weaponProficiency',
    grant: weaponProficiencyGrantFromFormRow(row as WeaponProficiencyItemForm),
  }
}

function toolProficiencyToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  if (!row.proficiencySource) return undefined
  return {
    kind: 'toolProficiency',
    grant: toolProficiencyGrantFromFormRow(row as ToolProficiencyItemForm),
  }
}

function skillProficiencyToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  if (!row.proficiencySource) return undefined
  return {
    kind: 'skillProficiency',
    grant: skillProficiencyGrantFromFormRow(row as SkillProficiencyItemForm),
  }
}

function armorTrainingToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  if (!row.proficiencySource) return undefined
  return {
    kind: 'armorTraining',
    grant: armorTrainingGrantFromFormRow(row as ArmorTrainingItemForm),
  }
}

function sensesToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  if (!row.senseType || row.senseRange === undefined) return undefined
  return { kind: 'sense', type: row.senseType as SenseId, range: row.senseRange }
}

function resistancesToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  if (!row.resistances?.length) return undefined
  return { kind: 'resistances', damageTypes: row.resistances as DamageTypeId[] }
}

function damageTypeToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  if (!row.damageType?.length) return undefined
  return { kind: 'damageType', damageTypes: row.damageType as DamageTypeId[] }
}

function movementToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  if (!row.movementMode || !row.movementOperation) return undefined

  if (row.movementOperation === 'match') {
    if (!row.movementMatchMode || row.movementMatchMode === row.movementMode) return undefined
    return {
      kind: 'movement',
      mode: row.movementMode,
      operation: 'match',
      matchMode: row.movementMatchMode,
    }
  }

  if (row.movementFeet === undefined) return undefined
  const feet = typeof row.movementFeet === 'number' ? row.movementFeet : Number(row.movementFeet)
  if (!Number.isFinite(feet)) return undefined

  if (row.movementOperation === 'increase') {
    return {
      kind: 'movement',
      mode: row.movementMode,
      operation: 'increase',
      feet: feet as MovementBonusFeet,
    }
  }

  return {
    kind: 'movement',
    mode: row.movementMode,
    operation: 'set',
    feet: feet as MovementSpeedFeet,
  }
}

function languagesToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  if (!row.language) return undefined
  return { kind: 'languages', languageIds: [row.language] }
}

/** Reads the shared category and count from an incomplete grant row. */
export function readFeatChoiceFromDraft(category: unknown, choose: unknown) {
  const count = typeof choose === 'string' && choose.trim() !== '' ? Number(choose) : choose
  const parsed = featChoiceGrantSchema.safeParse({
    category,
    choose: count === '' ? undefined : count,
  })
  return parsed.success ? parsed.data : undefined
}

function featChoiceToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  const choice = readFeatChoiceFromDraft(row.featCategory, row.featChoose)
  if (!choice) return undefined
  return {
    kind: 'featChoice',
    ...choice,
    ...(row.featAllowAnyQualifying ? { allowAnyQualifying: true } : {}),
    ...(row.featReplaceable ? { replaceable: true } : {}),
    ...(row.featRecommendedIds?.length ? { recommendedFeatIds: row.featRecommendedIds } : {}),
  }
}

function equipmentToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  if (!row.itemKind) return undefined
  return { kind: 'equipment', grant: equipmentGrantFromFormRow(row as EquipmentGrantItemForm) }
}

function spellsToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  const hasAvailability = row.spellAvailability === true
  const hasCasting = row.spellCastingEnabled === true
  if (!row.spellAbility || !row.spellIds?.length || (!hasAvailability && !hasCasting)) {
    return undefined
  }

  const limitedUse = hasCasting ? limitedUseFromForm(row) : undefined
  return {
    kind: 'spells',
    ability: row.spellAbility as Ability,
    spellIds: row.spellIds,
    ...(hasAvailability ? { availability: 'always_prepared' as const } : {}),
    ...(hasCasting
      ? {
          casting: {
            mode: 'free_cast' as const,
            ...(limitedUse ? { limitedUse } : {}),
            ...(row.spellAllowsSlotCasting ? { allowsSlotCasting: true } : {}),
          },
        }
      : {}),
  }
}

type GrantRowContentConverter = (row: GrantRowForm) => GrantWithoutRowId | undefined

function rollTargetsFromForm(row: GrantRowForm): CreatureRollTarget[] {
  const rolls: CreatureRollTarget[] = []
  for (const kind of row.rollTargets ?? []) {
    if (kind !== 'ability-check') {
      rolls.push({ kind })
      continue
    }
    if (!row.rollCheckAbility) continue
    rolls.push({
      kind: 'ability-check',
      ability: row.rollCheckAbility,
      ...(row.rollSkillId ? { skillId: row.rollSkillId } : {}),
    })
  }
  return rolls
}

function circumstanceFromForm(row: GrantRowForm): CreatureEffectCircumstance | undefined {
  if (!row.circumstanceKind) return undefined
  if (row.circumstanceKind === 'in-light') {
    return { kind: 'in-light', exposure: { kind: 'sunlight' } }
  }
  if (row.circumstanceKind !== 'vs-condition') return { kind: row.circumstanceKind }
  if (!row.circumstanceConditionId) return undefined
  return { kind: 'vs-condition', conditionId: row.circumstanceConditionId }
}

function rollAdjustmentToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  if (!row.rollMode) return undefined
  const rolls = rollTargetsFromForm(row)
  if (rolls.length === 0) return undefined
  if (row.circumstanceKind === 'vs-condition' && !row.circumstanceConditionId) return undefined
  const circumstance = circumstanceFromForm(row)
  return {
    kind: 'rollAdjustment',
    mode: row.rollMode,
    rolls,
    ...(circumstance ? { circumstance } : {}),
  }
}

function saveOutcomeOverrideToGrant(row: GrantRowForm): GrantWithoutRowId | undefined {
  const uses =
    typeof row.saveOutcomeUses === 'number' ? row.saveOutcomeUses : Number(row.saveOutcomeUses)
  if (!Number.isInteger(uses) || uses < 1 || !row.saveOutcomeRest) return undefined
  return {
    kind: 'saveOutcomeOverride',
    outcome: 'success',
    limitedUse: {
      kind: 'uses',
      count: { kind: 'fixed', value: uses },
      recovery: { minimumRest: row.saveOutcomeRest },
    },
  }
}

const FORM_ROW_TO_CONTENT_GRANT: Partial<Record<GrantRowType, GrantRowContentConverter>> = {
  senses: sensesToGrant,
  resistances: resistancesToGrant,
  damageType: damageTypeToGrant,
  movement: movementToGrant,
  languages: languagesToGrant,
  weaponProficiency: weaponProficiencyToGrant,
  toolProficiency: toolProficiencyToGrant,
  skillProficiency: skillProficiencyToGrant,
  armorTraining: armorTrainingToGrant,
  featChoice: featChoiceToGrant,
  equipment: equipmentToGrant,
  spells: spellsToGrant,
  rollAdjustment: rollAdjustmentToGrant,
  saveOutcomeOverride: saveOutcomeOverrideToGrant,
}

/**
 * Converts a single grant row form value into an atomic `ContentGrant`, or
 * `undefined` when the row is incomplete (transient/empty rows are silently
 * dropped).
 */
export function formRowToContentGrant(row: GrantRowForm): ContentGrant | undefined {
  const grant = FORM_ROW_TO_CONTENT_GRANT[row.grantType]?.(row)
  if (!grant) return undefined
  return { ...grant, id: grantIdFromRow(row) } as ContentGrant
}

// ---------------------------------------------------------------------------
// Primary mappers: GrantGroups ↔ flat GrantRowForm[]
// ---------------------------------------------------------------------------

/**
 * Flattens `grantGroups` into flat grant-row form values.
 * Each row receives an `unlockLevel` matching the group's `unlock.level`
 * (`undefined` for the default group, which maps to "When feature is gained").
 */
export function grantGroupsToFormRows(
  groups: GrantGroup[],
  _parentUnlock?: GrantUnlock,
): GrantRowForm[] {
  return flattenGrantGroups(groups).flatMap(({ grant, unlock }) =>
    contentGrantToFormRows(grant, unlock?.level),
  )
}

/**
 * Folds flat grant-row form values into canonical `GrantGroups`.
 * Rows are grouped by `unlockLevel`, then `normalizeGrantGroups` enforces
 * the canonical shape (sorted, no duplicates, default group first).
 * Empty / incomplete rows are silently dropped.
 */
export function formRowsToGrantGroups(
  rows: GrantRowForm[],
  parentUnlock?: GrantUnlock,
): GrantGroups {
  const byUnlock = new Map<number | undefined, GrantRowForm[]>()
  for (const row of rows) {
    const key = unlockLevelGroupKey(row.unlockLevel)
    const existing = byUnlock.get(key) ?? []
    byUnlock.set(key, [...existing, row])
  }

  const groups: GrantGroup[] = []

  const defaultRows = byUnlock.get(undefined)
  if (defaultRows) {
    const grants = defaultRows.flatMap((row) => {
      const grant = formRowToContentGrant(row)
      return grant ? [grant] : []
    })
    if (grants.length) groups.push({ grants })
  }

  const levelEntries = (
    Array.from(byUnlock.entries()) as Array<[number | undefined, GrantRowForm[]]>
  )
    .filter((entry): entry is [number, GrantRowForm[]] => entry[0] !== undefined)
    .sort(([a], [b]) => a - b)

  for (const [level, levelRows] of levelEntries) {
    const grants = levelRows.flatMap((row) => {
      const grant = formRowToContentGrant(row)
      return grant ? [grant] : []
    })
    if (grants.length) groups.push({ unlock: { level }, grants })
  }

  return normalizeGrantGroups(groups, parentUnlock)
}
