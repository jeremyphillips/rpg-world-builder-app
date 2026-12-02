import { deriveEnvelopeSaveAuthoringBinding, requireSaveMechanicalDescriptor } from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { composeEnvelopeSaveAuthoringFields } from '../../../../lib/forms/mechanics/compose-envelope-save-authoring-fields'
import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import { SAVING_THROW_SECTION_LEGEND } from '../../../../lib/forms/mechanics/saving-throw-field-copy'
import { monsterSaveOutcomeEffectsFields } from '../save/monster-action-save-outcome-effects'

export function monsterActionSaveSection(
  ctx: ContentFormCtx,
  namePrefix: string,
  currentActionId: string,
  input?: { familyId?: string },
): FormItem {
  const descriptor = requireSaveMechanicalDescriptor({
    namespace: 'monster-action',
    definitionId: 'save',
    familyId: input?.familyId,
  })
  const binding = deriveEnvelopeSaveAuthoringBinding({ descriptor })

  return {
    kind: 'group',
    heading: { label: SAVING_THROW_SECTION_LEGEND },
    fields: composeEnvelopeSaveAuthoringFields({
      ctx,
      binding,
      eligibility: {
        currentActionId,
        abilityReferencePolicy: 'ability-and-shared-casting',
        allowRepeatSave: true,
        allowFailureOrSuccessOutcome: true,
        previewContext: { kind: 'challenge-rating' },
      },
      namePrefix,
      failureOrSuccessControlIdPrefix: namePrefix.replaceAll('.', '-'),
      buildFailedOutcomeEffects: () =>
        monsterSaveOutcomeEffectsFields({
          ctx,
          namePrefix,
          arrayName: binding.paths.failedEffectsPath,
        }),
      buildSuccessOutcomeEffects: () =>
        monsterSaveOutcomeEffectsFields({
          ctx,
          namePrefix,
          arrayName: binding.paths.successEffectsPath,
        }),
    }),
  }
}
