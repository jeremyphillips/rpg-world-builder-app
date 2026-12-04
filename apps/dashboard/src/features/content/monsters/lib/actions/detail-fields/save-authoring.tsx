import {
  deriveEnvelopeSaveAuthoringBinding,
  qualifyEnvelopeSaveAuthoringRowPath,
  requireSaveMechanicalDescriptor,
} from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { composeEnvelopeSaveAuthoringFields } from '../../../../lib/forms/mechanics/save-authoring/compose-envelope-save-authoring-fields'
import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import { SAVING_THROW_SECTION_LEGEND } from '../../../../lib/forms/mechanics/save-authoring/saving-throw-field-copy'
import { MONSTER_SAVE_DC_ABILITY_LABEL } from './monster-action-mechanic-labels'
import { monsterSaveOutcomeEffectsFields } from '../save/monster-action-save-outcome-effects'

export function monsterActionSaveSection(
  ctx: ContentFormCtx,
  rowScopePrefix: string,
  currentActionId: string,
  input?: { familyId?: string },
): FormItem {
  const descriptor = requireSaveMechanicalDescriptor({
    namespace: 'monster-action',
    definitionId: 'save',
    familyId: input?.familyId,
  })
  const binding = deriveEnvelopeSaveAuthoringBinding({ descriptor })
  const qualify = (path: string) => qualifyEnvelopeSaveAuthoringRowPath(rowScopePrefix, path)

  return {
    kind: 'group',
    heading: { label: SAVING_THROW_SECTION_LEGEND },
    fields: composeEnvelopeSaveAuthoringFields({
      ctx,
      binding,
      eligibility: {
        currentActionId,
        abilityReferencePolicy: 'ability-and-shared-casting',
        saveDcSourceAbilityLabel: MONSTER_SAVE_DC_ABILITY_LABEL,
        allowFailureOrSuccessOutcome: true,
        previewContext: { kind: 'challenge-rating' },
      },
      rowScopePrefix,
      failureOrSuccessControlIdPrefix: rowScopePrefix.replaceAll('.', '-'),
      buildFailedOutcomeEffects: () =>
        monsterSaveOutcomeEffectsFields({
          ctx,
          arrayName: binding.paths.failedEffectsPath,
          listPath: qualify(binding.paths.failedEffectsPath),
          libraryPath: qualify(binding.paths.effectsPath),
          outcomesPath: qualify(binding.paths.outcomesPath),
          successEffectsPath: qualify(binding.paths.successEffectsPath),
          outcomeRole: 'failed',
        }),
      buildSuccessOutcomeEffects: () =>
        monsterSaveOutcomeEffectsFields({
          ctx,
          arrayName: binding.paths.successEffectsPath,
          listPath: qualify(binding.paths.successEffectsPath),
          libraryPath: qualify(binding.paths.effectsPath),
          successEffectsPath: qualify(binding.paths.successEffectsPath),
          outcomesPath: qualify(binding.paths.outcomesPath),
          outcomeRole: 'success',
        }),
    }),
  }
}
