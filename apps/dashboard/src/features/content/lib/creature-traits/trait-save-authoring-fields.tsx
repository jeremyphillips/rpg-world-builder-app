import {
  deriveEnvelopeSaveAuthoringBinding,
  qualifyEnvelopeSaveAuthoringRowPath,
  requireSaveMechanicalDescriptor,
  type AbilityPreviewContextAdapter,
} from '@rpg/contracts'
import type { FormItem } from '@rpg/ui/form'

import { composeEnvelopeSaveAuthoringFields } from '../forms/mechanics/save-authoring/compose-envelope-save-authoring-fields'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import { SAVING_THROW_SECTION_LEGEND } from '../forms/mechanics/save-authoring/saving-throw-field-copy'
import { savingThrowOutcomeEffectsFields } from '../effects/saving-throw-outcome-effects-fields'

const ROW_SCOPE_PREFIX = ''

export function traitSaveAuthoringFields(
  ctx: ContentFormCtx,
  input?: { previewContext?: AbilityPreviewContextAdapter; includeInlineTitleName?: boolean },
): FormItem[] {
  const descriptor = requireSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId: 'save',
  })
  const binding = deriveEnvelopeSaveAuthoringBinding({ descriptor })
  const qualify = (path: string) => qualifyEnvelopeSaveAuthoringRowPath(ROW_SCOPE_PREFIX, path)

  const includeInlineTitleName = input?.includeInlineTitleName ?? true

  return [
    ...(includeInlineTitleName
      ? ([
          {
            type: 'text',
            name: 'name',
            label: 'Name',
            required: true,
          },
        ] satisfies FormItem[])
      : []),
    {
      kind: 'group',
      heading: { label: SAVING_THROW_SECTION_LEGEND },
      fields: composeEnvelopeSaveAuthoringFields({
        ctx,
        binding,
        eligibility: {
          currentActionId: '',
          abilityReferencePolicy: 'ability-only',
          allowFailureOrSuccessOutcome: true,
          previewContext: input?.previewContext ?? { kind: 'none' },
        },
        rowScopePrefix: ROW_SCOPE_PREFIX,
        failureOrSuccessControlIdPrefix: 'trait-save',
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
