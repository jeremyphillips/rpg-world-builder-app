import { getOutcomeResultsForMethod, resolveEnvelopeSaveCapability } from '@rpg/contracts'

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

export type EnvelopeSaveAuthoringBinding = ReturnType<typeof resolveEnvelopeSaveCapability> & {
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

export function deriveEnvelopeSaveAuthoringBinding(
  input: Parameters<typeof resolveEnvelopeSaveCapability>[0] & { rowScopePrefix?: string },
): EnvelopeSaveAuthoringBinding {
  const { rowScopePrefix, ...attachment } = input
  return {
    ...resolveEnvelopeSaveCapability(attachment),
    paths: envelopeSaveAuthoringPaths(rowScopePrefix),
  }
}
