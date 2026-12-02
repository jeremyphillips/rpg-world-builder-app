import {
  deriveEnvelopeSaveAuthoringBinding,
  requireSaveMechanicalDescriptor,
  type AbilityPreviewContextAdapter,
} from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { composeEnvelopeSaveAuthoringFields } from '../forms/mechanics/compose-envelope-save-authoring-fields'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import { SAVING_THROW_SECTION_LEGEND } from '../forms/mechanics/saving-throw-field-copy'
import { savingThrowOutcomeEffectsFields } from '../effects/saving-throw-outcome-effects-fields'

export function traitSaveAuthoringFields(
  ctx: ContentFormCtx,
  input?: { previewContext?: AbilityPreviewContextAdapter },
): FormItem[] {
  const descriptor = requireSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId: 'save',
  })
  const binding = deriveEnvelopeSaveAuthoringBinding({ descriptor })
  const namePrefix = `${binding.fieldRoot}.`
  return [
    {
      type: 'text',
      name: 'name',
      label: 'Name',
      required: true,
    },
    {
      kind: 'group',
      heading: { label: SAVING_THROW_SECTION_LEGEND },
      fields: composeEnvelopeSaveAuthoringFields({
        ctx,
        binding,
        eligibility: {
          currentActionId: '',
          abilityReferencePolicy: 'ability-only',
          allowRepeatSave: true,
          allowFailureOrSuccessOutcome: true,
          previewContext: input?.previewContext ?? { kind: 'none' },
        },
        namePrefix,
        failureOrSuccessControlIdPrefix: 'trait-save',
        buildFailedOutcomeEffects: () =>
          savingThrowOutcomeEffectsFields({
            ctx,
            namePrefix,
            arrayName: binding.paths.failedEffectsPath,
            effectsCapability: binding.effectsCapability,
          }),
        buildSuccessOutcomeEffects: () =>
          savingThrowOutcomeEffectsFields({
            ctx,
            namePrefix,
            arrayName: binding.paths.successEffectsPath,
            effectsCapability: binding.effectsCapability,
          }),
      }),
    },
    {
      type: 'richtext',
      name: 'details',
      label: 'Details',
      optionalDisclosure: { intent: 'add', actionSubject: 'details' },
    },
  ]
}
