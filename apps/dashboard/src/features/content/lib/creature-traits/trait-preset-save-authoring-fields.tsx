import { ABILITY_IDS, getAbilityLabel, SAVE_DC_MAX, SAVE_DC_MIN } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import {
  SAVING_THROW_ABILITY_HINT,
  SAVING_THROW_ABILITY_LABEL,
} from '../forms/mechanics/saving-throw-field-copy'
import {
  MONSTER_SAVE_FAILED_LEGEND,
  MONSTER_SAVE_SUCCESSFUL_LEGEND,
} from '../../monsters/lib/monster-form-labels'
import { monsterSaveOutcomeEffectsFields } from '../../monsters/lib/actions/save/monster-action-save-outcome-effects'
import { TraitPresetSaveFailureOrSuccessField } from '../../monsters/components/form/traits/trait-preset-save-failure-or-success.slot'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import { distanceJoinedPairField } from '../forms/fields/content-distance-form-fields'
import {
  TRAIT_PRESET_SAVE_EFFECTS_PATH,
  TRAIT_PRESET_SAVE_FAILED_EFFECTS_PATH,
  TRAIT_PRESET_SAVE_OUTCOMES_PATH,
  TRAIT_PRESET_SAVE_SUCCESS_EFFECTS_PATH,
} from './trait-preset-save-outcomes'

const STENCH_RADIUS_FEET = [5, 10, 15, 20, 30] as const

function abilityOptions() {
  return ABILITY_IDS.map((id) => ({ value: id, label: getAbilityLabel(id) }))
}

/** Shared save body fields for trait presets (death burst). */
export function traitPresetSaveAuthoringFields(ctx: ContentFormCtx): FormItem[] {
  return [
    {
      type: 'select',
      name: 'saveAbility',
      label: SAVING_THROW_ABILITY_LABEL,
      options: abilityOptions(),
      hint: SAVING_THROW_ABILITY_HINT,
      required: true,
    },
    {
      type: 'number',
      name: 'dc',
      label: 'Save DC',
      required: true,
      min: SAVE_DC_MIN,
      max: SAVE_DC_MAX,
      digits: 2,
    },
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
      kind: 'group',
      heading: { label: MONSTER_SAVE_FAILED_LEGEND },
      headingScale: 'subsection',
      fields: monsterSaveOutcomeEffectsFields({
        ctx,
        namePrefix: '',
        arrayName: TRAIT_PRESET_SAVE_FAILED_EFFECTS_PATH,
        libraryPath: TRAIT_PRESET_SAVE_EFFECTS_PATH,
        outcomesPath: TRAIT_PRESET_SAVE_OUTCOMES_PATH,
        successEffectsPath: TRAIT_PRESET_SAVE_SUCCESS_EFFECTS_PATH,
        outcomeRole: 'failed',
      }),
    },
    {
      kind: 'group',
      heading: { label: MONSTER_SAVE_SUCCESSFUL_LEGEND },
      headingScale: 'subsection',
      fields: monsterSaveOutcomeEffectsFields({
        ctx,
        namePrefix: '',
        arrayName: TRAIT_PRESET_SAVE_SUCCESS_EFFECTS_PATH,
        libraryPath: TRAIT_PRESET_SAVE_EFFECTS_PATH,
        successEffectsPath: TRAIT_PRESET_SAVE_SUCCESS_EFFECTS_PATH,
        outcomeRole: 'success',
      }),
    },
    {
      kind: 'slot',
      name: '_traitPresetSaveFailureOrSuccess',
      sharedBindingNames: [TRAIT_PRESET_SAVE_OUTCOMES_PATH],
      issuePaths: [TRAIT_PRESET_SAVE_OUTCOMES_PATH],
      render: () => <TraitPresetSaveFailureOrSuccessField />,
    },
  ]
}
