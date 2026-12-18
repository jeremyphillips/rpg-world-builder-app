import { collectTabPathPrefixes, type TabValidationTab } from '@rpg/ui/form'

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
