import {
  DEFAULT_FIXED_SAVE_DC,
  deriveEnvelopeSaveAuthoringBinding,
  qualifyEnvelopeSaveAuthoringRowPath,
  requireSaveMechanicalDescriptor,
} from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { savingThrowOutcomeEffectsFields } from '../effects/saving-throw-outcome-effects-fields'
import { composeEnvelopeSaveAuthoringFields } from '../forms/mechanics/compose-envelope-save-authoring-fields'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'

const ROW_SCOPE_PREFIX = ''

/** Shared envelope save fields for creature trait presets (death burst). */
export function traitPresetSaveAuthoringFields(ctx: ContentFormCtx): FormItem[] {
  const descriptor = requireSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId: 'death-burst',
    familyId: 'death-burst',
  })
  const binding = deriveEnvelopeSaveAuthoringBinding({ descriptor })
  const qualify = (path: string) => qualifyEnvelopeSaveAuthoringRowPath(ROW_SCOPE_PREFIX, path)

  return composeEnvelopeSaveAuthoringFields({
    ctx,
    binding,
    optionalDisclosureGroupHeading: { label: 'Saving throw' },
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
    rowScopePrefix: ROW_SCOPE_PREFIX,
    failureOrSuccessControlIdPrefix: 'trait-preset',
    repeatSlotName: '_traitPresetResolutionRepeatSave',
    sharedOutcomeAddSlotName: '_traitPresetResolutionSharedOutcomeAdd',
    sharedOutcomeSectionSlotName: '_traitPresetResolutionSharedOutcomeSection',
    targetingHeadingScale: 'subsection',
    buildFailedOutcomeEffects: () =>
      savingThrowOutcomeEffectsFields({
        ctx,
        arrayName: binding.paths.failedEffectsPath,
        listPath: qualify(binding.paths.failedEffectsPath),
        libraryPath: qualify(binding.paths.effectsPath),
        outcomesPath: qualify(binding.paths.outcomesPath),
        successEffectsPath: qualify(binding.paths.successEffectsPath),
        outcomeRole: 'failed',
      }),
    buildSuccessOutcomeEffects: () =>
      savingThrowOutcomeEffectsFields({
        ctx,
        arrayName: binding.paths.successEffectsPath,
        listPath: qualify(binding.paths.successEffectsPath),
        libraryPath: qualify(binding.paths.effectsPath),
        successEffectsPath: qualify(binding.paths.successEffectsPath),
        outcomesPath: qualify(binding.paths.outcomesPath),
        outcomeRole: 'success',
      }),
  })
}
