/**
 * Thin madge@8 harness for dashboard form subgraph cycle checks (D-005).
 * dependencyFilter keeps traversal inside declared scope — no monorepo-wide graphs.
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import madge from 'madge'

export const dashboardRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

export type MadgeSubgraphOptions = {
  /** Paths relative to the dashboard package root. */
  seeds: string[]
  /** Directory prefixes relative to the dashboard package root. */
  scopeDirectoryPrefixes: string[]
}

function absoluteScopedPrefix(relativePrefix: string): string {
  const absolute = path.join(dashboardRoot, relativePrefix)
  return absolute.endsWith(path.sep) ? absolute : `${absolute}${path.sep}`
}

export async function collectScopedCircularDependencies(
  options: MadgeSubgraphOptions,
): Promise<string[][]> {
  const scopePrefixes = options.scopeDirectoryPrefixes.map(absoluteScopedPrefix)
  const dependencyFilter = (filepath: string) =>
    scopePrefixes.some((prefix) => filepath.startsWith(prefix))

  const seen = new Set<string>()
  const cycles: string[][] = []

  for (const seedRelative of options.seeds) {
    const seedAbsolute = path.join(dashboardRoot, seedRelative)
    const graph = await madge(seedAbsolute, {
      baseDir: dashboardRoot,
      fileExtensions: ['ts', 'tsx'],
      tsConfig: path.join(dashboardRoot, 'tsconfig.json'),
      dependencyFilter,
    })

    for (const cycle of await graph.circular()) {
      const key = [...cycle].sort().join('|')
      if (seen.has(key)) continue
      seen.add(key)
      cycles.push(cycle)
    }
  }

  return cycles
}

export function normalizeCyclePath(file: string): string {
  const normalized = path.isAbsolute(file) ? path.relative(dashboardRoot, file) : file
  return normalized.split(path.sep).join('/')
}

export function cycleTouchesFragments(cycle: string[], ...fragments: string[]): boolean {
  const normalized = cycle.map(normalizeCyclePath)
  return fragments.every((fragment) => normalized.some((file) => file.includes(fragment)))
}

export function cyclesTouchingFragments(cycles: string[][], ...fragments: string[]): string[][] {
  return cycles.filter((cycle) => cycleTouchesFragments(cycle, ...fragments))
}
