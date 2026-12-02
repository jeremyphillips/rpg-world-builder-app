import type { SaveMethodDcSourceKind } from '../../../vocab/mechanics/save-method-dc-source'
import { getOutcomeResultsForMethod } from './outcome-slots'
import {
  type SaveMechanicalDescriptor,
  type SaveMechanicalEffectsCapability,
} from './save-mechanical-descriptor'
import { envelopeSaveTargetingBinding, type SaveTargetingBinding } from './save-targeting-binding'

const SAVING_THROW_METHOD = { kind: 'saving-throw' } as const

export type EnvelopeSaveAuthoringBindingPaths = {
  readonly fieldRoot: 'save' | 'resolution'
  readonly methodPrefix: string
  readonly effectsPath: string
  readonly outcomesPath: string
  readonly failedEffectsPath: string
  readonly successEffectsPath: string
  readonly repeatPath: string
  readonly secondFailureEffectsPath: string
}

export type EnvelopeSaveAuthoringBinding = {
  readonly fieldRoot: 'save' | 'resolution'
  readonly targeting: SaveTargetingBinding
  readonly dcModes: readonly SaveMethodDcSourceKind[]
  readonly effectsCapability: SaveMechanicalEffectsCapability
  readonly paths: EnvelopeSaveAuthoringBindingPaths
}

/** Derives stable form paths from a field root and optional name prefix. */
export function envelopeSaveAuthoringPaths(
  fieldRoot: 'save' | 'resolution',
  namePrefix = '',
): EnvelopeSaveAuthoringBindingPaths {
  const root = namePrefix ? `${namePrefix}.${fieldRoot}` : fieldRoot
  const outcomesPath = `${root}.outcomes`
  const results = getOutcomeResultsForMethod(SAVING_THROW_METHOD)
  const failedIndex = results.indexOf('failed-save')
  const successIndex = results.indexOf('successful-save')
  const repeatPath = `${outcomesPath}.${failedIndex}.repeatSave`
  return {
    fieldRoot,
    methodPrefix: `${root}.method`,
    effectsPath: `${root}.effects`,
    outcomesPath,
    failedEffectsPath: `${outcomesPath}.${failedIndex}.effects`,
    successEffectsPath: `${outcomesPath}.${successIndex}.effects`,
    repeatPath,
    secondFailureEffectsPath: `${repeatPath}.secondFailure.effects`,
  }
}

/** Builds envelope save authoring binding from a registered mechanical descriptor. */
export function deriveEnvelopeSaveAuthoringBinding(input: {
  descriptor: SaveMechanicalDescriptor
  namePrefix?: string
}): EnvelopeSaveAuthoringBinding {
  const fieldRoot = input.descriptor.bindingPrefix
  return {
    fieldRoot,
    targeting: envelopeSaveTargetingBinding(input.descriptor),
    dcModes: input.descriptor.dcModes ?? [],
    effectsCapability: input.descriptor.effects,
    paths: envelopeSaveAuthoringPaths(fieldRoot, input.namePrefix),
  }
}
