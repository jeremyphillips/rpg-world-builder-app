import {
  armorClassFromProtection,
  creatureFormsDraftSchema,
  neutralAbilityScores,
  type ArmorClassRules,
  emptyContentMediaSchema,
  type ContentMedia,
  type ContentValidationIntent,
  type CreateMonsterInput,
  creatureSizeSchema,
  type CreatureFormsDraft,
  type FormDifferencesPresentation,
  type CreatureSize,
  type CreatureWeaponProficiencies,
  sortCreatureSizes,
  type Monster,
  type MonsterActionDraft,
  type MonsterBonusActionDraft,
  type MonsterLegendaryActionDraft,
  type MonsterReactionDraft,
} from '@rpg/contracts'
import type { DiceFormulaValue } from '@rpg/ui'
import type { FieldValues } from 'react-hook-form'

import {
  hitPointsDiceAuthoringFields,
  hitPointsDiceFromFormValues,
  MONSTER_HIT_POINTS_DICE_COUNT_FIELD,
  MONSTER_HIT_POINTS_FIXED_AVERAGE_FIELD,
  MONSTER_HIT_POINTS_STASH_FIELD,
  MONSTER_HIT_POINTS_USE_FIXED_FIELD,
} from '../statistics/monster-hit-points-form.lib'
import type { MONSTER_HIT_POINTS_DICE_FIELD } from '../statistics/monster-hit-points-form.lib'
import type { MonsterHitPointStash } from '../statistics/monster-variant-transitions'

import type { WeaponProficiencyMode } from '../../../classes/lib/class-form-constants'
import type { ContentFormInputCtx } from '../../../lib/forms/registry/content-form-registry'
import {
  movementAlternativeRecordToForm,
  movementRecordToRows,
  type MovementAlternativeFormValues,
  type MovementRowDraftFormValues,
} from '../../../lib/forms/fields/content-movement-form-fields'
import {
  finalizeContentInput,
  slugForInputParse,
} from '../../../lib/forms/registry/content-form-key-helpers'
import { hydrateOnHitInActionList } from '../../../lib/forms/mechanics/effects/hydrate-effect-end-authoring'
import { mapWeaponActionDamageToForm } from '../actions/weapon/monster-weapon-damage-form'
import {
  hydrateMonsterSaveResolutionInAction,
  withSaveOutcomeSlots,
} from '../actions/save/monster-save-resolution-target.lib'
import type { ContentPreparedWrite } from '../../../lib/forms/shells/submit/pipeline/content-prepared-write.types'
import {
  createProvenanceAccumulator,
  finishProvenanceAccumulator,
  mergeProvenancePart,
  type ProvenanceAccumulator,
} from '../../../lib/forms/shells/submit/pipeline/accumulate-prepared-write-provenance.lib'
import {
  normalizeMonsterFormValues,
  type MonsterNormalizeBaseline,
} from './normalize-monster-form-values'
import { hydrateMonsterTraitFormRows } from '../traits/monster-trait-form-hydration'
import { primeMultiattackReplacementActionsSnapshot } from '../actions/multiattack/monster-multiattack-replacement-form-sync'
import type { MonsterActionDraftRow } from '../actions/draft/monster-action-presets'
import {
  EMPTY_CREATURE_WEAPON_PROFICIENCIES,
  createMonsterDraftInputSchema,
  createMonsterInputSchema,
  updateMonsterDraftInputSchema,
  updateMonsterInputSchema,
} from '@rpg/contracts'

import {
  coerceCreatureWeaponProficienciesForForm,
  MONSTER_DEFAULT_WEAPON_PROFICIENCY_MODE,
  weaponProficiencyHydrationFromWeapons,
} from '../creature-details/monster-weapon-proficiencies-form.lib'

/** Form state uses a weapon grant set; save normalizes to persisted target rows. */
export type MonsterFormProficiencies = Omit<Monster['proficiencies'], 'weapons'> & {
  weapons: CreatureWeaponProficiencies
}

export type MonsterEquipmentFormEntry = Monster['equipment'][number]

/** Persists sizes in ascending rank; chip UI order uses `rankSizeOptionsForChips` separately. */
export function canonicalizeMonsterFormSizes(
  sizes: Monster['sizes'] | undefined,
): Monster['sizes'] | undefined {
  if (!sizes?.length) return sizes
  const parsed: CreatureSize[] = []
  for (const size of sizes) {
    const result = creatureSizeSchema.safeParse(size)
    if (!result.success) return sizes
    parsed.push(result.data)
  }
  return sortCreatureSizes(parsed, 'asc')
}

export type MonsterFormValues = FieldValues & {
  name: string
  description?: string
  sizes?: Monster['sizes']
  creatureType?: Monster['creatureType']
  creatureFamilyIds?: Monster['creatureFamilyIds']
  classIds?: Monster['classIds']
  alignment?: Monster['alignment']
  abilityScores: Monster['abilityScores']
  armorClass: {
    naturalArmorBonus: number
    useFixedAc: boolean
    fixedValue?: number
  }
  hitPoints: Monster['hitPoints'] | { kind: 'fixed'; average?: number; formula?: string }
  movement: MovementRowDraftFormValues[]
  movementAlternative?: MovementAlternativeFormValues
  hover?: boolean
  senses: Array<{ type: Monster['senses'][number]['type']; range?: number }>
  communication: Monster['communication']
  challengeRating?: Monster['challengeRating']
  experiencePointsOverride?: number
  proficiencies: MonsterFormProficiencies
  defenses: Monster['defenses']
  equipment: MonsterEquipmentFormEntry[]
  traits: Monster['traits']
  forms?: CreatureFormsDraft & { differencesPresentation?: FormDifferencesPresentation }
  /** Action rows mirror Zod draft schemas; save normalization parses to publish shape. */
  actions: MonsterActionDraft[]
  bonusActions: MonsterBonusActionDraft[]
  reactions: MonsterReactionDraft[]
  lair?: Monster['lair']
  legendaryActions?: {
    uses?: { normal?: number; inLair?: number }
    actions: MonsterLegendaryActionDraft[]
  }
  [MONSTER_HIT_POINTS_USE_FIXED_FIELD]?: boolean
  [MONSTER_HIT_POINTS_DICE_FIELD]?: DiceFormulaValue
  [MONSTER_HIT_POINTS_STASH_FIELD]?: MonsterHitPointStash
  [MONSTER_HIT_POINTS_FIXED_AVERAGE_FIELD]?: number
  weaponProficiencyMode?: WeaponProficiencyMode
  weaponProficiencyReconciliationPending?: boolean
  media?: ContentMedia
}

export function resolveMonsterCreateDefaultValues(): MonsterFormValues {
  const values: MonsterFormValues = {
    name: '',
    sizes: [],
    abilityScores: neutralAbilityScores(),
    armorClass: { naturalArmorBonus: 0, useFixedAc: false },
    hitPoints: { kind: 'hit-dice', count: 1 },
    [MONSTER_HIT_POINTS_USE_FIXED_FIELD]: false,
    [MONSTER_HIT_POINTS_DICE_COUNT_FIELD]: 1,
    [MONSTER_HIT_POINTS_STASH_FIELD]: {},
    movement: [{ mode: 'walk', feet: 30 }],
    senses: [],
    communication: {},
    proficiencies: {
      savingThrows: [],
      skills: [],
      languages: [],
      weapons: { ...EMPTY_CREATURE_WEAPON_PROFICIENCIES },
    },
    defenses: {
      vulnerabilities: [],
      resistances: [],
      immunities: [],
      conditionImmunities: [],
    },
    equipment: [],
    traits: [],
    actions: [],
    bonusActions: [],
    reactions: [],
    legendaryActions: { actions: [] },
    weaponProficiencyMode: MONSTER_DEFAULT_WEAPON_PROFICIENCY_MODE,
    weaponProficiencyReconciliationPending: false,
  }
  primeMultiattackReplacementActionsSnapshot(values.actions as MonsterActionDraftRow[])
  return values
}

function hitPointsAuthoringFromEntity(
  entity: Monster,
): Pick<
  MonsterFormValues,
  | typeof MONSTER_HIT_POINTS_USE_FIXED_FIELD
  | typeof MONSTER_HIT_POINTS_DICE_FIELD
  | typeof MONSTER_HIT_POINTS_STASH_FIELD
  | typeof MONSTER_HIT_POINTS_FIXED_AVERAGE_FIELD
> {
  const useFixed = entity.hitPoints.kind === 'fixed'
  const dice = hitPointsDiceFromFormValues({
    hitPoints: entity.hitPoints,
    sizes: entity.sizes,
  })
  return {
    [MONSTER_HIT_POINTS_USE_FIXED_FIELD]: useFixed,
    ...(dice
      ? hitPointsDiceAuthoringFields(dice)
      : {
          [MONSTER_HIT_POINTS_DICE_COUNT_FIELD]:
            entity.hitPoints.kind === 'hit-dice' ? entity.hitPoints.count : 1,
        }),
    [MONSTER_HIT_POINTS_STASH_FIELD]: {},
    ...(useFixed && entity.hitPoints.kind === 'fixed' && entity.hitPoints.average !== undefined
      ? { [MONSTER_HIT_POINTS_FIXED_AVERAGE_FIELD]: entity.hitPoints.average }
      : {}),
  }
}

function armorClassFormValue(entity: Monster, rules?: ArmorClassRules) {
  const armorClass = entity.armorClass ?? {}
  return {
    naturalArmorBonus: armorClass.naturalArmorBonus ?? 0,
    useFixedAc: armorClass.fixedAcOffset !== undefined,
    ...(armorClass.fixedAcOffset !== undefined && rules
      ? { fixedValue: armorClassFromProtection(rules, armorClass.fixedAcOffset) }
      : {}),
  }
}

function communicationFormValuesFromEntity(
  communication: Monster['communication'] | undefined,
): MonsterFormValues['communication'] {
  return communication ?? {}
}

function hydrateEntityActionListForForm(actions: readonly Record<string, unknown>[]) {
  return hydrateOnHitInActionList(
    actions
      .map(mapWeaponActionDamageToForm)
      .map((action) => {
        // These action editors register the on-hit effects array on mount.
        const { kind } = action
        if (kind === 'multiattack') return { ...action, description: action.description ?? '' }
        if (kind !== 'attack' && kind !== 'weapon' && kind !== 'natural-weapon') return action
        return {
          ...action,
          description: action.description ?? '',
          onHit: action.onHit ?? { effects: [] },
        }
      })
      .map((action) => withSaveOutcomeSlots(hydrateMonsterSaveResolutionInAction(action))),
  )
}

function actionListFormValues(actions: Monster['actions']): MonsterActionDraft[]
function actionListFormValues(actions: Monster['bonusActions']): MonsterBonusActionDraft[]
function actionListFormValues(actions: Monster['reactions']): MonsterReactionDraft[]
function actionListFormValues(
  actions: Monster['actions'] | Monster['bonusActions'] | Monster['reactions'],
): MonsterActionDraft[] | MonsterBonusActionDraft[] | MonsterReactionDraft[] {
  return hydrateEntityActionListForForm(actions) as MonsterActionDraft[]
}

function legendaryActionFormValues(entity: Monster) {
  // The mounted action editor always registers this field array.
  if (!entity.legendaryActions) return { legendaryActions: { actions: [] } }
  return {
    legendaryActions: {
      ...(entity.legendaryActions.uses !== undefined ? { uses: entity.legendaryActions.uses } : {}),
      actions: hydrateEntityActionListForForm(
        entity.legendaryActions.actions,
      ) as MonsterLegendaryActionDraft[],
    },
  }
}

export function monsterToFormValues(
  entity: Monster,
  ctx?: { armorClassRules?: ArmorClassRules },
): MonsterFormValues {
  const weapons = coerceCreatureWeaponProficienciesForForm(entity.proficiencies.weapons)
  const parsedForms = entity.forms ? creatureFormsDraftSchema.safeParse(entity.forms) : undefined

  const values: MonsterFormValues = {
    name: entity.name,
    description: entity.description ?? '',
    sizes: canonicalizeMonsterFormSizes(entity.sizes),
    creatureType: entity.creatureType,
    creatureFamilyIds: entity.creatureFamilyIds,
    classIds: entity.classIds,
    alignment: entity.alignment,
    abilityScores: entity.abilityScores,
    armorClass: armorClassFormValue(entity, ctx?.armorClassRules),
    hitPoints: entity.hitPoints,
    ...hitPointsAuthoringFromEntity(entity),
    movement: movementRecordToRows(entity.movement),
    ...(entity.movementAlternative
      ? { movementAlternative: movementAlternativeRecordToForm(entity.movementAlternative) }
      : {}),
    hover: entity.hover,
    senses: entity.senses ?? [],
    communication: communicationFormValuesFromEntity(entity.communication),
    challengeRating: entity.challengeRating,
    experiencePointsOverride: entity.experiencePointsOverride,
    ...(entity.lair !== undefined ? { lair: entity.lair } : {}),
    proficiencies: {
      ...entity.proficiencies,
      weapons,
    },
    defenses: entity.defenses,
    equipment: entity.equipment,
    traits: hydrateMonsterTraitFormRows(entity.traits) as Monster['traits'],
    ...(parsedForms?.success
      ? {
          forms: {
            ...parsedForms.data,
            definedForms: parsedForms.data.definedForms.map((form) => ({
              ...form,
              speechRestricted: form.overrides?.canSpeak === false,
              ...(form.overrides?.movement
                ? {
                    movementOverride: {
                      rows: movementRecordToRows(form.overrides.movement.speeds),
                      ...(form.overrides.movement.hover ? { hover: true as const } : {}),
                    },
                  }
                : {}),
            })),
          },
        }
      : {}),
    actions: actionListFormValues(entity.actions),
    bonusActions: actionListFormValues(entity.bonusActions),
    reactions: actionListFormValues(entity.reactions),
    ...legendaryActionFormValues(entity),
    ...(() => {
      const hydration = weaponProficiencyHydrationFromWeapons(weapons)
      return {
        weaponProficiencyMode: hydration.mode,
        weaponProficiencyReconciliationPending: hydration.reconciliationPending,
      }
    })(),
    media: entity.media ?? emptyContentMediaSchema,
  }
  primeMultiattackReplacementActionsSnapshot(values.actions as MonsterActionDraftRow[])
  return values
}

/**
 * Lists whose absence must survive update schema defaults. `monsterBodySchema`
 * fills a missing array with `[]`, and a system patch stores that as a clear.
 */
const MONSTER_SYSTEM_PATCH_LIST_KEYS = ['traits', 'actions', 'bonusActions', 'reactions'] as const

function omitAbsentSystemPatchLists(
  parsed: Record<string, unknown>,
  normalized: Record<string, unknown>,
  entity: Monster | undefined,
): Record<string, unknown> {
  if (entity?.catalogLayer !== 'system') return parsed
  const next = { ...parsed }
  for (const key of MONSTER_SYSTEM_PATCH_LIST_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(normalized, key)) delete next[key]
  }
  return next
}

export function baselineFromEntity(
  entity: Monster | undefined,
): MonsterNormalizeBaseline | undefined {
  if (!entity) return undefined
  return {
    hover: entity.hover,
    movementAlternative: entity.movementAlternative,
    creatureFamilyIds: entity.creatureFamilyIds,
    classIds: entity.classIds,
    description: entity.description,
    experiencePointsOverride: entity.experiencePointsOverride,
    lair: entity.lair,
  }
}

export function buildMonsterInput(
  values: MonsterFormValues,
  ctx: ContentFormInputCtx<Monster> | undefined,
  validationIntent: ContentValidationIntent,
  provenance?: ProvenanceAccumulator,
): CreateMonsterInput {
  const normalized = normalizeMonsterFormValues(values, {
    baseline: baselineFromEntity(ctx?.entity),
    intent: validationIntent,
    mode: ctx?.entity ? 'update' : 'create',
    armorClassRules: ctx?.armorClassRules,
    provenance,
  })
  const slug = slugForInputParse(
    typeof normalized.name === 'string' ? normalized.name : values.name,
    ctx,
  )
  const payload = { ...normalized, slug }
  const schema = ctx?.entity
    ? validationIntent === 'draft'
      ? updateMonsterDraftInputSchema
      : updateMonsterInputSchema
    : validationIntent === 'draft'
      ? createMonsterDraftInputSchema
      : createMonsterInputSchema
  const parsed = schema.parse(payload) as Record<string, unknown>
  return finalizeContentInput(
    omitAbsentSystemPatchLists(parsed, normalized, ctx?.entity),
    ctx,
  ) as CreateMonsterInput
}

export function buildMonsterPreparedWrite(
  values: MonsterFormValues,
  ctx: ContentFormInputCtx<Monster> | undefined,
  validationIntent: ContentValidationIntent,
): ContentPreparedWrite<CreateMonsterInput> {
  const acc = createProvenanceAccumulator()
  const payload = buildMonsterInput(values, ctx, validationIntent, acc)
  mergeProvenancePart(acc, { pathMap: { name: 'slug' } })
  return { payload, provenance: finishProvenanceAccumulator(acc) }
}
