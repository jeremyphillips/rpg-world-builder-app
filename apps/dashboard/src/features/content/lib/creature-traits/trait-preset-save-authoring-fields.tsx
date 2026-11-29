import { getResolutionOutcomeResultLabel } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { SaveFailureOrSuccessField } from '../../monsters/components/form/actions/save/save-failure-or-success.slot'
import { monsterSaveOutcomeEffectsFields } from '../../monsters/lib/actions/save/monster-action-save-outcome-effects'
import { distanceJoinedPairField } from '../forms/fields/content-distance-form-fields'
import { fixedSaveDcField } from '../forms/mechanics/fixed-save-dc-field'
import { saveAbilityField } from '../forms/mechanics/save-ability-field'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import {
  TRAIT_PRESET_SAVE_EFFECTS_PATH,
  TRAIT_PRESET_SAVE_FAILED_EFFECTS_PATH,
  TRAIT_PRESET_SAVE_OUTCOMES_PATH,
  TRAIT_PRESET_SAVE_PATH,
  TRAIT_PRESET_SAVE_SUCCESS_EFFECTS_PATH,
} from './trait-preset-save-outcomes'

const STENCH_RADIUS_FEET = [5, 10, 15, 20, 30] as const

const SAVE_FAILED_LEGEND = getResolutionOutcomeResultLabel('failed-save')
const SAVE_SUCCESSFUL_LEGEND = getResolutionOutcomeResultLabel('successful-save')

/** Shared save body fields for trait presets (death burst). */
export function traitPresetSaveAuthoringFields(ctx: ContentFormCtx): FormItem[] {
  return [
    {
      kind: 'group',
      name: TRAIT_PRESET_SAVE_PATH,
      heading: { label: 'Saving throw' },
      optionalDisclosure: {
        intent: 'add',
        actionSubject: 'saving throw',
        expandWhenPresent: true,
        expandWhenPopulated: false,
        seedWhen: () => ({
          effects: [],
          outcomes: [
            { result: 'failed-save', effects: [] },
            { result: 'successful-save', effects: [] },
          ],
        }),
      },
      fields: [
        saveAbilityField({ name: `${TRAIT_PRESET_SAVE_PATH}.saveAbility`, width: 'full' }),
        fixedSaveDcField({ name: `${TRAIT_PRESET_SAVE_PATH}.dc`, required: true }),
        distanceJoinedPairField({
          amountName: `${TRAIT_PRESET_SAVE_PATH}.emanationFeet`,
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
          heading: { label: SAVE_FAILED_LEGEND },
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
          heading: { label: SAVE_SUCCESSFUL_LEGEND },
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
          render: () => (
            <SaveFailureOrSuccessField
              outcomesPath={TRAIT_PRESET_SAVE_OUTCOMES_PATH}
              controlIdPrefix="trait-preset"
            />
          ),
        },
      ],
    },
  ]
}
