import type { SaveMethodDcSourceKind } from '../../../../vocab/mechanics/save-method-dc-source'
import { getOutcomeResultsForMethod } from '../outcomes/outcome-slots'
import {
  requireSaveMechanicalDescriptor,
  type SaveMechanicalDescriptorKey,
  type SaveMechanicalEffectsCapability,
} from './save-mechanical-descriptor'
import { envelopeSaveTargetingBinding, type SaveTargetingBinding } from './save-targeting-binding'

const SAVING_THROW_METHOD = { kind: 'saving-throw' } as const

export type EnvelopeSaveAuthoringBindingPaths = {
  readonly fieldRoot: 'resolution'
  readonly methodPrefix: string
  readonly effectsPath: string
  readonly outcomesPath: string
  readonly failedEffectsPath: string
  readonly successEffectsPath: string
  readonly repeatPath: string
  readonly secondFailureEffectsPath: string
}

export type EnvelopeSaveAuthoringBinding = {
  readonly fieldRoot: 'resolution'
  readonly targeting: SaveTargetingBinding
  readonly dcModes: readonly SaveMethodDcSourceKind[]
  readonly effectsCapability: SaveMechanicalEffectsCapability
  readonly paths: EnvelopeSaveAuthoringBindingPaths
}

/**
 * Row scope qualifies envelope paths for nested hosts (`actions.0`, `traits.2`, …).
 * Use `''` when the Form walker already supplies the row prefix on field names.
 * Never pass `resolution`, `resolution.*`, or a value derived from `fieldRoot`.
 */
export function assertEnvelopeSaveRowScopePrefix(rowScopePrefix: string): void {
  if (!rowScopePrefix) return
  if (rowScopePrefix.split('.').includes('resolution')) {
    throw new Error(
      `Envelope save row scope must not include "resolution" (received "${rowScopePrefix}")`,
    )
  }
}

/** Prepends row scope for fully qualified RHF mutate/watch paths. */
export function qualifyEnvelopeSaveAuthoringRowPath(rowScopePrefix: string, path: string): string {
  assertEnvelopeSaveRowScopePrefix(rowScopePrefix)
  return rowScopePrefix ? `${rowScopePrefix}.${path}` : path
}

/** Derives stable form paths from the resolution field root and optional row scope prefix. */
export function envelopeSaveAuthoringPaths(rowScopePrefix = ''): EnvelopeSaveAuthoringBindingPaths {
  assertEnvelopeSaveRowScopePrefix(rowScopePrefix)
  const fieldRoot = 'resolution' as const
  const root = rowScopePrefix ? `${rowScopePrefix}.${fieldRoot}` : fieldRoot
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
export function deriveEnvelopeSaveAuthoringBinding(
  input: SaveMechanicalDescriptorKey & { rowScopePrefix?: string },
): EnvelopeSaveAuthoringBinding {
  const descriptor = requireSaveMechanicalDescriptor(input)
  if (descriptor.presentation !== 'envelope') {
    throw new Error(`Save definition "${input.definitionId}" uses locked sentence authoring.`)
  }
  return {
    fieldRoot: descriptor.bindingPrefix,
    targeting: envelopeSaveTargetingBinding(descriptor),
    dcModes: descriptor.dcModes ?? [],
    effectsCapability: descriptor.effects,
    paths: envelopeSaveAuthoringPaths(input.rowScopePrefix),
  }
}
