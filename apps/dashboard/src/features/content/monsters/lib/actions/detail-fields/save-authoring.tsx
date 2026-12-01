import { getResolutionOutcomeResultLabel } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import { saveAbilityField } from '../../../../lib/forms/mechanics/save-ability-field'
import { abilitySourceKindDependent } from '../../../../lib/forms/mechanics/ability-source-dependent-field'
import {
  SAVING_THROW_CONFIGURATION_LEGEND,
  SAVING_THROW_DC_SOURCE_LABEL,
  SAVING_THROW_SECTION_LEGEND,
  SAVING_THROW_SPELLCASTING_HINT,
} from '../../../../lib/forms/mechanics/saving-throw-field-copy'
import {
  monsterSaveAreaModeForAction,
  structuredSaveTargetingFields,
} from '../../../../lib/forms/mechanics/structured-save-targeting-fields'
import {
  MONSTER_SAVE_DC_ABILITY_LABEL,
  MONSTER_SAVE_DC_PROFICIENCY_LABEL,
} from '../../monster-form-labels'
import { MonsterActionCastingAbilityField } from '../../../components/form/actions/shared/casting-ability.slot'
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

function monsterActionSaveDcDependent(namePrefix: string, currentActionId: string): FormItem {
  return abilitySourceKindDependent({
    source: { prefix: 'dcSource', role: 'save-dc' },
    context: { kind: 'challenge-rating' },
    casting: { currentActionId, hint: SAVING_THROW_SPELLCASTING_HINT },
    controllerLabel: SAVING_THROW_DC_SOURCE_LABEL,
    required: { controller: true },
    abilityField: {
      label: MONSTER_SAVE_DC_ABILITY_LABEL,
      width: 'full',
      required: true,
    },
    abilityFields: [
      {
        type: 'switch',
        name: 'dcSource.proficient',
        label: MONSTER_SAVE_DC_PROFICIENCY_LABEL,
        labelPosition: 'inline',
        width: 'full',
      },
    ],
    renderCastingAbility: ({ casting, role }) => (
      <MonsterActionCastingAbilityField
        name={`${namePrefix}.dcSource.castingAbility`}
        currentActionId={casting.currentActionId}
        required
        hint={casting.hint}
        preview={role}
      />
    ),
  })
}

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
  const areaMode = monsterSaveAreaModeForAction({ familyId: input?.familyId })
  return {
    kind: 'group',
    heading: { label: SAVING_THROW_SECTION_LEGEND },
    fields: [
      {
        kind: 'group',
        headingScale: 'subsection',
        heading: { label: SAVING_THROW_CONFIGURATION_LEGEND },
        separator: 'subtle',
        fields: [
          saveAbilityField({ name: 'resolution.method.ability', width: 'full' }),
          monsterActionSaveDcDependent(namePrefix, currentActionId),
        ],
      },
      ...structuredSaveTargetingFields({
        ctx,
        areaMode,
        resolutionPrefix: 'resolution',
        includeOccupantRequirements: areaMode === 'areaFromSelf',
        shapeHint: 'Area measured from the monster.',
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
