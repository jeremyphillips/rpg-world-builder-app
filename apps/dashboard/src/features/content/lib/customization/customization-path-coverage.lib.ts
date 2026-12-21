import { collectTabPathPrefixes, type TabValidationTab } from '@rpg/ui/form'

import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import type { AnyContentFormDef } from '../forms/registry/content-form-registry'
import {
  buildCustomizationFieldIndex,
  collectFormItemsForIndex,
} from './customization-field-index.lib'
import { resolveCustomizationOwningSectionId } from './resolve-customization-sections'

export type CollectCustomizationCoveragePathsOptions = {
  /** When true, also tests a synthetic nested path under each prefix (row field changes). */
  includeNestedChildSuffix?: boolean
  filter?: (path: string) => boolean
}

export function collectCustomizationCoveragePaths(
  tabs: readonly TabValidationTab[],
  pathOwners: Readonly<Record<string, string>> | undefined,
  options: CollectCustomizationCoveragePathsOptions = {},
): string[] {
  const paths = new Set<string>()

  for (const tab of tabs) {
    for (const prefix of collectTabPathPrefixes(tab)) {
      if (options.filter && !options.filter(prefix)) continue
      paths.add(prefix)
      if (options.includeNestedChildSuffix) {
        paths.add(`${prefix}.nestedChild`)
      }
    }
  }

  for (const path of Object.keys(pathOwners ?? {})) {
    paths.add(path)
  }

  return [...paths].sort()
}

export function listUnownedCustomizationPaths(
  paths: readonly string[],
  tabs: readonly TabValidationTab[],
  pathOwners: Readonly<Record<string, string>> | undefined,
): string[] {
  return paths.filter((path) => resolveCustomizationOwningSectionId(path, tabs, pathOwners) == null)
}

/** Overlay-relevant paths for tabless form defs (top-level fields and collection roots). */
export function collectTablessCustomizationCoveragePaths(
  def: Pick<AnyContentFormDef, 'buildFields' | 'nameField'>,
  ctx: ContentFormCtx,
): string[] {
  const nameField = def.nameField(ctx)
  const fields = def.buildFields(ctx)
  const index = buildCustomizationFieldIndex(collectFormItemsForIndex(fields, undefined, nameField))
  const paths = new Set<string>()
  for (const path of index.topLevelFieldOrder) paths.add(path)
  for (const path of index.arrays.keys()) paths.add(path)
  return [...paths].sort()
}
