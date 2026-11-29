import {
  DAMAGE_AURA_AFFECTED_ENTRIES,
  DAMAGE_TYPE_TERM,
  DEFAULT_FIXED_SAVE_DC,
  DISTANCE_UNITS,
  ELEMENTAL_FORM_SPACE_ENTRIES,
  GRAPPLE_DAMAGE_RELATIONSHIP_ENTRIES,
  SAVE_DC_MAX,
  SAVE_DC_MIN,
  TRAIT_TURN_TIMING_ENTRIES,
  getTermSentenceForm,
  SENSE_RANGES,
  standardFeet,
  TIME_UNIT_ENTRIES,
} from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import {
  buildActiveDamageTypeFieldOptions,
  vocabularyComboboxFieldForTerm,
} from '@/features/vocabulary'
import { rollValueFieldConfigs } from '../../../lib/forms/mechanics/roll-value-fields'

import { traitPresetSaveAuthoringFields } from '@/features/content/lib/creature-traits/trait-preset-save-authoring-fields'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import {
  distanceAmountOptions,
  distanceJoinedPairField,
} from '../../../lib/forms/fields/content-distance-form-fields'

const HOLD_BREATH_MINUTES = [1, 5, 10, 15, 30] as const
const HOLD_BREATH_HOURS = [1, 2, 4, 8, 12, 24] as const
const STANDING_LEAP_FEET = standardFeet(10, 60, 10)
const REGENERATION_HIT_POINTS = standardFeet(5, 30, 5)
const STENCH_RADIUS_FEET = [5, 10, 15, 20, 30] as const

const DURATION_UNITS = (['hour', 'minute'] as const).map((unit) => ({
  value: unit,
  label: getTermSentenceForm(TIME_UNIT_ENTRIES[unit], 1),
}))

function durationPair(amountName: string, unitName?: string): FormItem {
  const resolvedUnitName =
    unitName ??
    (amountName === 'count'
      ? 'unit'
      : amountName === 'submersionCount'
        ? 'submersionUnit'
        : 'outsideWaterBreathUnit')
  return distanceJoinedPairField({
    amountName,
    label: 'Duration',
    presets: HOLD_BREATH_HOURS,
    unitName: resolvedUnitName,
    unitOptions: DURATION_UNITS,
    presetsByUnit: {
      hour: distanceAmountOptions(HOLD_BREATH_HOURS),
      minute: distanceAmountOptions(HOLD_BREATH_MINUTES),
    },
    allowCustom: true,
    customMin: 1,
    customMax: 1440,
    clearAmountWhenUnitChanges: true,
    digits: 2,
  })
}

/** Parameter fields for a configurable trait. Fixed presets return none. */
export function monsterTraitPresetFields(
  preset: string,
  ctx: Pick<ContentFormCtx, 'damageTypeVocabulary'> = {},
): FormItem[] {
  switch (preset) {
    case 'hold-breath':
      return [durationPair('count')]
    case 'illumination':
      return [
        distanceJoinedPairField({
          amountName: 'radius',
          label: 'Bright radius',
          presets: SENSE_RANGES,
          allowCustom: true,
          customMin: 5,
          customMax: 120,
        }),
      ]
    case 'standing-leap':
      return [
        distanceJoinedPairField({
          amountName: 'longJump',
          label: 'Long Jump',
          presets: STANDING_LEAP_FEET,
          allowCustom: true,
          customMin: 5,
          customMax: 60,
        }),
      ]
    case 'swarm':
      return [{ type: 'text', name: 'noun', label: 'Tiny creature' }]
    case 'regeneration':
      return [
        distanceJoinedPairField({
          amountName: 'hitPoints',
          label: 'Hit Points regained per turn',
          presets: REGENERATION_HIT_POINTS,
          fixedUnitLabel: 'HP',
          allowCustom: true,
          customMin: 1,
          customMax: 30,
          digits: 2,
        }),
        {
          type: 'checkbox',
          name: 'regeneratesAtZeroHp',
          label: 'Regenerates at 0 HP',
          defaultValue: false,
        },
        vocabularyComboboxFieldForTerm(DAMAGE_TYPE_TERM, {
          name: 'interruptedByDamageTypes',
          label: 'Damage types that interrupt regeneration',
          multiple: true,
          options: buildActiveDamageTypeFieldOptions(ctx.damageTypeVocabulary),
        }),
      ]
    case 'water-breathing':
      return [durationPair('outsideWaterBreathAmount')]
    default:
      return waveTwoTraitFields(preset, ctx)
  }
}

function waveTwoTraitFields(
  preset: string,
  ctx: Pick<ContentFormCtx, 'damageTypeVocabulary'> = {},
): FormItem[] {
  switch (preset) {
    case 'bloodied-fury':
      return [
        {
          type: 'select',
          name: 'attackScope',
          label: 'Attack rolls',
          required: true,
          defaultValue: 'any',
          options: [
            { value: 'any', label: 'Any attack roll' },
            { value: 'melee', label: 'Melee attack rolls' },
          ],
        },
      ]
    case 'ethereal-sight':
      return [
        {
          type: 'select',
          name: 'direction',
          label: 'Sight direction',
          required: true,
          options: [
            { value: 'material-to-ethereal', label: 'Material to Ethereal' },
            { value: 'both', label: 'Both directions' },
          ],
        },
        distanceJoinedPairField({
          amountName: 'sightRangeFeet',
          label: 'Sight range',
          presets: SENSE_RANGES,
          allowCustom: true,
          customMin: 5,
          customMax: 120,
          required: true,
          digits: 2,
        }),
      ]
    case 'mimicry':
      return [
        {
          type: 'select',
          name: 'sounds',
          label: 'Sounds mimicked',
          required: true,
          options: [
            { value: 'animal-and-humanoid', label: 'Animal sounds and humanoid voices' },
            { value: 'simple-heard', label: 'Previously heard simple sounds' },
          ],
        },
        {
          type: 'number',
          name: 'insightDc',
          label: 'Insight DC',
          required: true,
          min: 1,
          max: 30,
          digits: 2,
        },
      ]
    case 'elemental-form':
      return [
        distanceJoinedPairField({
          amountName: 'passageWidth.value',
          unitName: 'passageWidth.unit',
          label: 'Minimum passage width',
          presets: [1, 6, 12],
          unitOptions: (['in', 'ft'] as const).map((unit) => ({
            value: unit,
            label: DISTANCE_UNITS[unit].label,
          })),
          allowCustom: true,
          customMin: 1,
          customMax: 60,
          required: true,
          digits: 2,
        }),
        {
          type: 'select',
          name: 'occupiedSpace',
          label: 'Can occupy the space of',
          required: true,
          defaultValue: 'any',
          options: Object.entries(ELEMENTAL_FORM_SPACE_ENTRIES).map(([value, entry]) => ({
            value,
            label: entry.label,
          })),
        },
      ]
    case 'damage-aura':
      return [
        distanceJoinedPairField({
          amountName: 'emanationFeet',
          label: 'Emanation distance',
          presets: STENCH_RADIUS_FEET,
          allowCustom: true,
          customMin: 5,
          customMax: 120,
          required: true,
          digits: 2,
        }),
        {
          type: 'select',
          name: 'timing',
          label: 'Timing',
          required: true,
          options: Object.entries(TRAIT_TURN_TIMING_ENTRIES).map(([value, entry]) => ({
            value,
            label: entry.label,
          })),
        },
        {
          type: 'select',
          name: 'affected',
          label: 'Affected creatures',
          required: true,
          options: Object.entries(DAMAGE_AURA_AFFECTED_ENTRIES).map(([value, entry]) => ({
            value,
            label: entry.label,
          })),
        },
        ...rollValueFieldConfigs({
          namePrefix: 'damageRoll',
          label: 'Damage roll',
          required: true,
        }),
        vocabularyComboboxFieldForTerm(DAMAGE_TYPE_TERM, {
          name: 'damageTypeId',
          label: 'Damage type',
          required: true,
          multiple: false,
          options: buildActiveDamageTypeFieldOptions(ctx.damageTypeVocabulary),
        }),
      ]
    case 'grapple-damage':
      return [
        {
          type: 'chips',
          name: 'relationships',
          label: 'Grapple relationships',
          hint: 'Choose which creatures take damage from this trait.',
          required: true,
          min: 1,
          defaultValue: ['grappling', 'grappled-by'],
          options: Object.entries(GRAPPLE_DAMAGE_RELATIONSHIP_ENTRIES).map(([value, entry]) => ({
            value,
            label: entry.label,
          })),
        },
        ...rollValueFieldConfigs({
          namePrefix: 'damageRoll',
          label: 'Damage roll',
          required: true,
        }),
        vocabularyComboboxFieldForTerm(DAMAGE_TYPE_TERM, {
          name: 'damageTypeId',
          label: 'Damage type',
          required: true,
          multiple: false,
          options: buildActiveDamageTypeFieldOptions(ctx.damageTypeVocabulary),
        }),
      ]
    case 'amorphous':
    case 'compression':
      return [
        distanceJoinedPairField({
          amountName: 'passageWidth.value',
          unitName: 'passageWidth.unit',
          label: 'Passage width',
          presets: [1, 6],
          unitOptions: (['in', 'ft'] as const).map((unit) => ({
            value: unit,
            label: DISTANCE_UNITS[unit].label,
          })),
          allowCustom: true,
          customMin: 1,
          customMax: 60,
          required: true,
          digits: 2,
        }),
      ]
    case 'berserk':
      return [
        {
          type: 'checkbox',
          name: 'canBeCalmed',
          label: 'Creator can calm it',
          defaultValue: false,
        },
        {
          type: 'number',
          name: 'triggerDieFaces',
          label: 'Check die',
          required: true,
          min: 4,
          max: 20,
          defaultValue: 6,
          digits: 2,
        },
        {
          type: 'number',
          name: 'triggerOn',
          label: 'Trigger on',
          required: true,
          min: 1,
          max: 20,
          defaultValue: 6,
          digits: 2,
        },
        {
          type: 'number',
          name: 'creatorDistanceFeet',
          label: 'Creator distance',
          min: 5,
          max: 120,
          defaultValue: 60,
          digits: 2,
          visibility: {
            dependsOn: ['canBeCalmed'],
            visibleWhen: (values) => values['canBeCalmed'] === true,
          },
        },
        {
          type: 'number',
          name: 'persuasionDc',
          label: 'Persuasion DC',
          min: SAVE_DC_MIN,
          max: SAVE_DC_MAX,
          defaultValue: 15,
          digits: 2,
          visibility: {
            dependsOn: ['canBeCalmed'],
            visibleWhen: (values) => values['canBeCalmed'] === true,
          },
        },
      ]
    case 'elemental-restoration':
      return [
        {
          type: 'select',
          name: 'element',
          label: 'Element',
          required: true,
          options: [
            { value: 'air', label: 'Air' },
            { value: 'fire', label: 'Fire' },
          ],
        },
      ]
    case 'stench':
      return [
        {
          type: 'number',
          name: 'dc',
          label: 'Save DC',
          required: true,
          min: SAVE_DC_MIN,
          max: SAVE_DC_MAX,
          defaultValue: DEFAULT_FIXED_SAVE_DC,
          digits: 2,
        },
        distanceJoinedPairField({
          amountName: 'radius',
          label: 'Emanation radius',
          presets: STENCH_RADIUS_FEET,
          allowCustom: true,
          customMin: 5,
          customMax: 120,
          required: true,
          digits: 2,
        }),
        {
          type: 'checkbox',
          name: 'successImmunity',
          label: 'Immunity on success',
          defaultValue: false,
        },
      ]
    case 'amphibiousness':
      return [
        {
          kind: 'group',
          name: 'submersionRequirement',
          heading: { label: 'Submersion requirement' },
          optionalDisclosure: {
            intent: 'add',
            actionSubject: 'submersion requirement',
          },
          fields: [durationPair('submersionCount', 'submersionUnit')],
        },
      ]
    case 'difficult-terrain-aura':
      return [
        distanceJoinedPairField({
          amountName: 'emanationFeet',
          label: 'Emanation distance',
          presets: STENCH_RADIUS_FEET,
          allowCustom: true,
          customMin: 5,
          customMax: 120,
          required: true,
          digits: 2,
        }),
      ]
    case 'damage-absorption':
      return [
        vocabularyComboboxFieldForTerm(DAMAGE_TYPE_TERM, {
          name: 'damageTypeId',
          label: 'Damage type',
          required: true,
          multiple: false,
          options: buildActiveDamageTypeFieldOptions(ctx.damageTypeVocabulary),
        }),
        {
          type: 'checkbox',
          name: 'negateTriggeringDamage',
          label: 'Negate triggering damage',
          hint: 'The creature takes no damage from the selected type and instead regains Hit Points equal to the damage dealt.',
          defaultValue: false,
        },
      ]
    case 'running-leap':
      return [
        distanceJoinedPairField({
          amountName: 'runningStartFeet',
          label: 'Running start',
          presets: standardFeet(5, 60, 5),
          allowCustom: true,
          customMin: 5,
          customMax: 60,
          required: true,
          digits: 2,
        }),
        distanceJoinedPairField({
          amountName: 'longJumpFeet',
          label: 'Long Jump distance',
          presets: standardFeet(10, 120, 5),
          allowCustom: true,
          customMin: 5,
          customMax: 120,
          required: true,
          digits: 2,
        }),
      ]
    case 'tunneler':
      return [
        distanceJoinedPairField({
          amountName: 'tunnelDiameterFeet',
          label: 'Tunnel diameter',
          presets: standardFeet(5, 30, 5),
          allowCustom: true,
          customMin: 5,
          customMax: 60,
          required: true,
          digits: 2,
        }),
      ]
    case 'incorporeal-movement':
      return rollValueFieldConfigs({
        namePrefix: 'objectEndDamage',
        label: 'Damage roll',
        required: true,
        defaultFaces: 10,
      })
    case 'undead-fortitude':
      return [
        {
          type: 'number',
          name: 'dcBonus',
          label: 'DC bonus',
          hint: 'Added to the damage taken.',
          required: true,
          min: 0,
          max: 30,
          defaultValue: 5,
          digits: 2,
        },
      ]
    case 'freeze':
      return [
        distanceJoinedPairField({
          amountName: 'speedReductionFeet',
          label: 'Speed reduction',
          presets: standardFeet(5, 60, 5),
          allowCustom: true,
          customMin: 5,
          customMax: 120,
          required: true,
          digits: 2,
        }),
      ]
    case 'aura-of-authority':
      return [
        distanceJoinedPairField({
          amountName: 'emanationFeet',
          label: 'Emanation distance',
          presets: STENCH_RADIUS_FEET,
          allowCustom: true,
          customMin: 5,
          customMax: 120,
          required: true,
          digits: 2,
        }),
      ]
    case 'death-burst':
      return traitPresetSaveAuthoringFields(ctx)
    case 'fear-aura':
      return [
        distanceJoinedPairField({
          amountName: 'emanationFeet',
          label: 'Emanation distance',
          presets: [10, 15, 20, 30],
          allowCustom: true,
          customMin: 5,
          customMax: 120,
          required: true,
          digits: 2,
        }),
        {
          type: 'number',
          name: 'dc',
          label: 'Save DC',
          required: true,
          min: SAVE_DC_MIN,
          max: SAVE_DC_MAX,
          defaultValue: 21,
          digits: 2,
        },
      ]
    default:
      return []
  }
}

export function monsterTraitPresetDefaults(preset: string): Record<string, unknown> {
  switch (preset) {
    case 'hold-breath':
      return { count: 1, unit: 'hour' }
    case 'illumination':
      return { radius: 10 }
    case 'standing-leap':
      return { longJump: 10 }
    case 'regeneration':
      return { hitPoints: 10, regeneratesAtZeroHp: false, interruptedByDamageTypes: [] }
    case 'bloodied-fury':
      return { attackScope: 'any' }
    case 'elemental-form':
      return { passageWidth: { value: 1, unit: 'in' }, occupiedSpace: 'any' }
    case 'amorphous':
    case 'compression':
      return { passageWidth: { value: 1, unit: 'in' } }
    case 'grapple-damage':
      return { relationships: ['grappling', 'grappled-by'] }
    case 'berserk':
      return {
        canBeCalmed: false,
        triggerDieFaces: 6,
        triggerOn: 6,
        creatorDistanceFeet: 60,
        persuasionDc: 15,
      }
    case 'stench':
      return { dc: DEFAULT_FIXED_SAVE_DC, successImmunity: false }
    case 'ethereal-sight':
      return { sightRangeFeet: 60 }
    case 'running-leap':
      return { runningStartFeet: 10, longJumpFeet: 25 }
    case 'tunneler':
      return { tunnelDiameterFeet: 10 }
    case 'incorporeal-movement':
      return { objectEndDamage: { dice: { count: 1, faces: 10 } } }
    case 'undead-fortitude':
      return { dcBonus: 5 }
    case 'freeze':
      return { speedReductionFeet: 20 }
    case 'aura-of-authority':
      return { emanationFeet: 10 }
    case 'fear-aura':
      return { emanationFeet: 20, dc: 21 }
    case 'death-burst':
      return {
        effects: [],
        outcomes: [
          { result: 'failed-save', effects: [] },
          { result: 'successful-save', effects: [] },
        ],
      }
    case 'damage-absorption':
      return { negateTriggeringDamage: false }
    default:
      return {}
  }
}
