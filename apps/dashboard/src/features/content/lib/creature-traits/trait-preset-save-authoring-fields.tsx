import {
  DEFAULT_FIXED_SAVE_DC,
  deathBurstSaveTargetingBinding,
  getResolutionOutcomeResultLabel,
} from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { savingThrowOutcomeEffectsFields } from '../effects/saving-throw-outcome-effects-fields'
import { failureOrSuccessSaveAuthoringFields } from '../forms/mechanics/failed-or-success-save-authoring-fields'
import { envelopeSaveConfigurationFields } from '../forms/mechanics/envelope-save-configuration-fields'
import { structuredFailedSaveSubsectionFields } from '../forms/mechanics/repeat-save-authoring-fields'
import { structuredSaveTargetingFields } from '../forms/mechanics/structured-save-targeting-fields'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import {
  TRAIT_PRESET_SAVE_EFFECTS_PATH,
  TRAIT_PRESET_SAVE_FAILED_EFFECTS_PATH,
  TRAIT_PRESET_SAVE_OUTCOMES_PATH,
  TRAIT_PRESET_SAVE_PATH,
  TRAIT_PRESET_SAVE_REPEAT_PATH,
  TRAIT_PRESET_SAVE_SECOND_FAILURE_EFFECTS_PATH,
  TRAIT_PRESET_SAVE_SUCCESS_EFFECTS_PATH,
} from './trait-preset-save-outcomes'

const TRAIT_PRESET_PRECEDING_FAILED_EFFECTS_PATH = '../../../../effects'

const SAVE_FAILED_LEGEND = getResolutionOutcomeResultLabel('failed-save')
const SAVE_SUCCESSFUL_LEGEND = getResolutionOutcomeResultLabel('successful-save')

const TRAIT_SAVE_METHOD_PREFIX = `${TRAIT_PRESET_SAVE_PATH}.method`

/** Shared envelope save fields for creature trait presets (death burst). */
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
          selectionMode: 'self',
          areaOfEffect: { shape: 'emanation' },
          method: {
            kind: 'saving-throw',
            ability: 'dex',
            dcSource: { kind: 'fixed', dc: DEFAULT_FIXED_SAVE_DC },
          },
          effects: [],
          outcomes: [
            { result: 'failed-save', effects: [] },
            { result: 'successful-save', effects: [] },
          ],
        }),
      },
      fields: [
        envelopeSaveConfigurationFields({
          methodPrefix: TRAIT_SAVE_METHOD_PREFIX,
          currentActionId: '',
        }),
        ...structuredSaveTargetingFields({
          ctx,
          binding: deathBurstSaveTargetingBinding(),
          headingScale: 'subsection',
        }),
        {
          kind: 'group',
          heading: { label: SAVE_FAILED_LEGEND },
          headingScale: 'subsection',
          separator: 'subtle',
          fields: structuredFailedSaveSubsectionFields({
            ctx,
            namePrefix: '',
            repeatPath: TRAIT_PRESET_SAVE_REPEAT_PATH,
            repeatWatchPath: TRAIT_PRESET_SAVE_REPEAT_PATH,
            secondFailureEffectsPath: TRAIT_PRESET_SAVE_SECOND_FAILURE_EFFECTS_PATH,
            precedingEffectsPath: TRAIT_PRESET_PRECEDING_FAILED_EFFECTS_PATH,
            repeatSlotName: '_traitPresetSaveRepeatSave',
            libraryPath: TRAIT_PRESET_SAVE_EFFECTS_PATH,
            outcomesPath: TRAIT_PRESET_SAVE_OUTCOMES_PATH,
            successEffectsPath: TRAIT_PRESET_SAVE_SUCCESS_EFFECTS_PATH,
            buildFirstTierEffectFields: () =>
              savingThrowOutcomeEffectsFields({
                ctx,
                namePrefix: '',
                arrayName: TRAIT_PRESET_SAVE_FAILED_EFFECTS_PATH,
                libraryPath: TRAIT_PRESET_SAVE_EFFECTS_PATH,
                outcomesPath: TRAIT_PRESET_SAVE_OUTCOMES_PATH,
                successEffectsPath: TRAIT_PRESET_SAVE_SUCCESS_EFFECTS_PATH,
                outcomeRole: 'failed',
              }),
          }),
        },
        {
          kind: 'group',
          heading: { label: SAVE_SUCCESSFUL_LEGEND },
          headingScale: 'subsection',
          separator: 'subtle',
          fields: savingThrowOutcomeEffectsFields({
            ctx,
            namePrefix: '',
            arrayName: TRAIT_PRESET_SAVE_SUCCESS_EFFECTS_PATH,
            libraryPath: TRAIT_PRESET_SAVE_EFFECTS_PATH,
            successEffectsPath: TRAIT_PRESET_SAVE_SUCCESS_EFFECTS_PATH,
            outcomeRole: 'success',
          }),
        },
        ...failureOrSuccessSaveAuthoringFields({
          outcomesPath: TRAIT_PRESET_SAVE_OUTCOMES_PATH,
          addSlotName: '_traitPresetSaveSharedOutcomeAdd',
          sectionSlotName: '_traitPresetSaveSharedOutcomeSection',
          controlIdPrefix: 'trait-preset',
        }),
      ],
    },
  ]
}
