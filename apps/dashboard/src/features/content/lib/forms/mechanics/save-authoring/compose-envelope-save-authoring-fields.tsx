import type { EnvelopeSaveAuthoringBinding } from './envelope-save-authoring-binding'
import { getResolutionOutcomeResultLabel } from '@rpg/contracts'
import { qualifyEnvelopeSaveAuthoringRowPath } from './envelope-save-authoring-binding'
import type { FormHeading, FormItem } from '@rpg/ui/form'

import type { AbilityPreviewContextAdapter } from '@rpg/contracts'

import type { ContentFormCtx } from '../../registry/content-form-registry'
import { envelopeSaveConfigurationFields } from './envelope-save-configuration-fields'
import { failureOrSuccessSaveAuthoringFields } from './failed-or-success-save-authoring-fields'
import { structuredFailedSaveSubsectionFields } from './repeat-save-authoring-fields'
import { structuredSaveTargetingFields } from './structured-save-targeting-fields'

export type EnvelopeSaveAuthoringPreviewContext = AbilityPreviewContextAdapter

export type AbilityReferencePolicy = 'ability-only' | 'ability-and-shared-casting'

export type EnvelopeSaveAuthoringEligibility = {
  currentActionId: string
  abilityReferencePolicy: AbilityReferencePolicy
  /** Overrides shared save DC ability-reference label (monsters use monster copy). */
  saveDcSourceAbilityLabel?: string
  allowFailureOrSuccessOutcome: boolean
  optionalDisclosure?: {
    intent: 'add'
    actionSubject: string
    seedWhen: () => unknown
  }
  previewContext: EnvelopeSaveAuthoringPreviewContext
}

export type ComposeEnvelopeSaveAuthoringFieldsInput = {
  ctx: ContentFormCtx
  binding: EnvelopeSaveAuthoringBinding
  eligibility: EnvelopeSaveAuthoringEligibility
  /** Row scope only (`actions.0`, `traits.2`, or `''` when the walker supplies row prefix). */
  rowScopePrefix: string
  buildFailedOutcomeEffects: () => FormItem[]
  buildSuccessOutcomeEffects: () => FormItem[]
  failureOrSuccessControlIdPrefix: string
  repeatSlotName?: string
  sharedOutcomeAddSlotName?: string
  sharedOutcomeSectionSlotName?: string
  targetingHeadingScale?: 'subsection' | 'section'
  precedingFailedEffectsPath?: string
  optionalDisclosureGroupHeading?: FormHeading
}

const PRECEDING_FAILED_EFFECTS_PATH = '../../../../effects'

function envelopeSaveInnerFields(input: ComposeEnvelopeSaveAuthoringFieldsInput): FormItem[] {
  const { binding, eligibility, paths } = {
    binding: input.binding,
    eligibility: input.eligibility,
    paths: input.binding.paths,
  }
  const qualify = (path: string) => qualifyEnvelopeSaveAuthoringRowPath(input.rowScopePrefix, path)
  const failedLegend = getResolutionOutcomeResultLabel('failed-save')
  const successLegend = getResolutionOutcomeResultLabel('successful-save')

  const fields: FormItem[] = [
    envelopeSaveConfigurationFields({
      methodPrefix: paths.methodPrefix,
      currentActionId: eligibility.currentActionId,
      abilityReferencePolicy: eligibility.abilityReferencePolicy,
      dcModes: binding.dcModes,
      previewContext: eligibility.previewContext,
      saveDcSourceAbilityLabel: eligibility.saveDcSourceAbilityLabel,
    }),
    ...structuredSaveTargetingFields({
      ctx: input.ctx,
      binding: binding.targeting,
      headingScale: input.targetingHeadingScale,
    }),
    {
      kind: 'group',
      heading: { label: failedLegend },
      headingScale: 'subsection',
      separator: 'subtle',
      fields: structuredFailedSaveSubsectionFields({
        ctx: input.ctx,
        rowScopePrefix: input.rowScopePrefix,
        repeatPath: paths.repeatPath,
        repeatWatchPath: qualify(paths.repeatPath),
        secondFailureEffectsPath: paths.secondFailureEffectsPath,
        precedingEffectsPath: input.precedingFailedEffectsPath ?? PRECEDING_FAILED_EFFECTS_PATH,
        repeatSlotName: input.repeatSlotName,
        libraryPath: paths.effectsPath,
        outcomesPath: paths.outcomesPath,
        successEffectsPath: paths.successEffectsPath,
        buildFirstTierEffectFields: input.buildFailedOutcomeEffects,
      }),
    },
    {
      kind: 'group',
      heading: { label: successLegend },
      headingScale: 'subsection',
      separator: 'subtle',
      fields: input.buildSuccessOutcomeEffects(),
    },
  ]

  if (eligibility.allowFailureOrSuccessOutcome) {
    fields.push(
      ...failureOrSuccessSaveAuthoringFields({
        outcomesPath: paths.outcomesPath,
        addSlotName: input.sharedOutcomeAddSlotName ?? '_saveSharedOutcomeAdd',
        sectionSlotName: input.sharedOutcomeSectionSlotName ?? '_saveSharedOutcomeSection',
        controlIdPrefix: input.failureOrSuccessControlIdPrefix,
      }),
    )
  }

  return fields
}

/** Shared envelope save field composition derived from mechanical binding + host eligibility. */
export function composeEnvelopeSaveAuthoringFields(
  input: ComposeEnvelopeSaveAuthoringFieldsInput,
): FormItem[] {
  const inner = envelopeSaveInnerFields(input)
  const disclosure = input.eligibility.optionalDisclosure
  if (!disclosure) return inner

  return [
    {
      kind: 'group',
      ...(input.optionalDisclosureGroupHeading
        ? { heading: input.optionalDisclosureGroupHeading }
        : {}),
      name: input.binding.fieldRoot,
      optionalDisclosure: {
        intent: disclosure.intent,
        actionSubject: disclosure.actionSubject,
        expandWhenPresent: true,
        expandWhenPopulated: false,
        seedWhen: disclosure.seedWhen,
      },
      fields: inner,
    },
  ]
}
