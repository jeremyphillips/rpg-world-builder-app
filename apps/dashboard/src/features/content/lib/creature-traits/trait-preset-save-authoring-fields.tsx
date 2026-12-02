import {
  DEFAULT_FIXED_SAVE_DC,
  deriveEnvelopeSaveAuthoringBinding,
  requireSaveMechanicalDescriptor,
} from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { savingThrowOutcomeEffectsFields } from '../effects/saving-throw-outcome-effects-fields'
import { composeEnvelopeSaveAuthoringFields } from '../forms/mechanics/compose-envelope-save-authoring-fields'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'

/** Shared envelope save fields for creature trait presets (death burst). */
export function traitPresetSaveAuthoringFields(ctx: ContentFormCtx): FormItem[] {
  const descriptor = requireSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId: 'death-burst',
    familyId: 'death-burst',
  })
  const binding = deriveEnvelopeSaveAuthoringBinding({ descriptor })

  return [
    {
      kind: 'group',
      heading: { label: 'Saving throw' },
      fields: composeEnvelopeSaveAuthoringFields({
        ctx,
        binding,
        eligibility: {
          currentActionId: '',
          abilityReferencePolicy: 'ability-only',
          allowRepeatSave: true,
          allowFailureOrSuccessOutcome: true,
          previewContext: { kind: 'challenge-rating' },
          optionalDisclosure: {
            intent: 'add',
            actionSubject: 'saving throw',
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
        },
        namePrefix: '',
        failureOrSuccessControlIdPrefix: 'trait-preset',
        repeatSlotName: '_traitPresetSaveRepeatSave',
        targetingHeadingScale: 'subsection',
        buildFailedOutcomeEffects: () =>
          savingThrowOutcomeEffectsFields({
            ctx,
            namePrefix: '',
            arrayName: binding.paths.failedEffectsPath,
            libraryPath: binding.paths.effectsPath,
            outcomesPath: binding.paths.outcomesPath,
            successEffectsPath: binding.paths.successEffectsPath,
            outcomeRole: 'failed',
          }),
        buildSuccessOutcomeEffects: () =>
          savingThrowOutcomeEffectsFields({
            ctx,
            namePrefix: '',
            arrayName: binding.paths.successEffectsPath,
            libraryPath: binding.paths.effectsPath,
            successEffectsPath: binding.paths.successEffectsPath,
            outcomeRole: 'success',
          }),
      }),
    },
  ]
}
