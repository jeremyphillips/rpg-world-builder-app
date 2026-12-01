import { getResolutionOutcomeResultLabel, monsterSaveTargetingBinding } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import { envelopeSaveConfigurationFields } from '../../../../lib/forms/mechanics/envelope-save-configuration-fields'
import { SAVING_THROW_SECTION_LEGEND } from '../../../../lib/forms/mechanics/saving-throw-field-copy'
import { structuredSaveTargetingFields } from '../../../../lib/forms/mechanics/structured-save-targeting-fields'
import { failureOrSuccessSaveAuthoringFields } from '../../../../lib/forms/mechanics/failed-or-success-save-authoring-fields'
import { structuredFailedSaveSubsectionFields } from '../../../../lib/forms/mechanics/repeat-save-authoring-fields'
import { monsterSaveOutcomeEffectsFields } from '../save/monster-action-save-outcome-effects'
import {
  MONSTER_SAVE_FAILED_EFFECTS_PATH,
  MONSTER_SAVE_OUTCOMES_PATH,
  MONSTER_SAVE_REPEAT_PATH,
  MONSTER_SAVE_SECOND_FAILURE_EFFECTS_PATH,
  MONSTER_SAVE_SUCCESS_EFFECTS_PATH,
} from '../save/monster-action-save-outcomes'

/** From a second-failure effect row, reach first-failure `effects`. */
const PRECEDING_FAILED_EFFECTS_PATH = '../../../../effects'

const SAVE_FAILED_LEGEND = getResolutionOutcomeResultLabel('failed-save')
const SAVE_SUCCESSFUL_LEGEND = getResolutionOutcomeResultLabel('successful-save')

function monsterSaveFailedSubsection(ctx: ContentFormCtx, namePrefix: string): FormItem {
  return {
    kind: 'group',
    heading: { label: SAVE_FAILED_LEGEND },
    headingScale: 'subsection',
    separator: 'subtle',
    fields: structuredFailedSaveSubsectionFields({
      ctx,
      namePrefix,
      repeatPath: MONSTER_SAVE_REPEAT_PATH,
      repeatWatchPath: MONSTER_SAVE_REPEAT_PATH,
      secondFailureEffectsPath: MONSTER_SAVE_SECOND_FAILURE_EFFECTS_PATH,
      precedingEffectsPath: PRECEDING_FAILED_EFFECTS_PATH,
      buildFirstTierEffectFields: () =>
        monsterSaveOutcomeEffectsFields({
          ctx,
          namePrefix,
          arrayName: MONSTER_SAVE_FAILED_EFFECTS_PATH,
        }),
    }),
  }
}

function monsterSaveSuccessfulSubsection(ctx: ContentFormCtx, namePrefix: string): FormItem {
  return {
    kind: 'group',
    heading: { label: SAVE_SUCCESSFUL_LEGEND },
    headingScale: 'subsection',
    separator: 'subtle',
    fields: [
      ...monsterSaveOutcomeEffectsFields({
        ctx,
        namePrefix,
        arrayName: MONSTER_SAVE_SUCCESS_EFFECTS_PATH,
      }),
    ],
  }
}

export function monsterActionSaveSection(
  ctx: ContentFormCtx,
  namePrefix: string,
  currentActionId: string,
  input?: { familyId?: string },
): FormItem {
  return {
    kind: 'group',
    heading: { label: SAVING_THROW_SECTION_LEGEND },
    fields: [
      envelopeSaveConfigurationFields({
        methodPrefix: 'resolution.method',
        currentActionId,
      }),
      ...structuredSaveTargetingFields({
        ctx,
        binding: monsterSaveTargetingBinding({ familyId: input?.familyId }),
      }),
      monsterSaveFailedSubsection(ctx, namePrefix),
      monsterSaveSuccessfulSubsection(ctx, namePrefix),
      ...failureOrSuccessSaveAuthoringFields({
        outcomesPath: MONSTER_SAVE_OUTCOMES_PATH,
        addSlotName: '_saveSharedOutcomeAdd',
        sectionSlotName: '_saveSharedOutcomeSection',
        controlIdPrefix: namePrefix.replaceAll('.', '-'),
      }),
    ],
  }
}
