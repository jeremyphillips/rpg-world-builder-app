/**
 * Thin madge@8 harness for dashboard form subgraph cycle checks (D-005).
 * dependencyFilter keeps traversal inside declared scope — no monorepo-wide graphs.
 */
import { readFileSync } from 'node:fs'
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

/** Field-shell modules slot entry graphs must not reach (transitive). */
export const SLOT_FIELD_SHELL_BANNED_FRAGMENTS = [
  'form-field.tsx',
  'field-layout.tsx',
  'field-anatomy-regions.tsx',
  'composite-group.client.tsx',
] as const

export function modulePathTouchesBannedFieldShell(normalizedPath: string): string | undefined {
  const hit = SLOT_FIELD_SHELL_BANNED_FRAGMENTS.find((fragment) =>
    normalizedPath.includes(fragment),
  )
  return hit
}

type MadgeGraphBuildOptions = {
  seeds: string[]
  scopeDirectoryPrefixes?: string[]
  /** When true, madge may follow imports into `packages/ui` (cycle checks). Slot boundary stays false. */
  includeUiPackage?: boolean
}

const monorepoPackagesUiSrc = path.resolve(dashboardRoot, '../../packages/ui/src')

async function buildMadgeGraph(options: MadgeGraphBuildOptions) {
  const scopePrefixes = options.scopeDirectoryPrefixes?.map(absoluteScopedPrefix) ?? [
    path.join(dashboardRoot, 'src') + path.sep,
  ]
  const uiPrefix = monorepoPackagesUiSrc.endsWith(path.sep)
    ? monorepoPackagesUiSrc
    : `${monorepoPackagesUiSrc}${path.sep}`
  const dependencyFilter = (filepath: string) => {
    const inScope = scopePrefixes.some((prefix) => filepath.startsWith(prefix))
    if (inScope) return true
    return options.includeUiPackage === true && filepath.startsWith(uiPrefix)
  }

  const merged: Record<string, string[]> = {}
  for (const seedRelative of options.seeds) {
    const seedAbsolute = path.join(dashboardRoot, seedRelative)
    const graph = await madge(seedAbsolute, {
      baseDir: dashboardRoot,
      fileExtensions: ['ts', 'tsx'],
      tsConfig: path.join(dashboardRoot, 'tsconfig.json'),
      dependencyFilter,
    })
    Object.assign(merged, graph.obj())
  }
  return merged
}

/** Walks import edges from seeds and returns normalized dashboard-relative paths. */
export async function collectTransitiveModulePaths(
  options: MadgeGraphBuildOptions,
): Promise<string[]> {
  const merged = await buildMadgeGraph(options)
  const queue = [...Object.keys(merged)]
  const seen = new Set<string>()

  while (queue.length > 0) {
    const current = queue.shift()
    if (!current || seen.has(current)) continue
    seen.add(current)
    const deps = merged[current] ?? []
    for (const dep of deps) {
      if (!seen.has(dep)) queue.push(dep)
    }
  }

  return [...seen].map(normalizeCyclePath).sort()
}

export type SlotFieldShellViolation = {
  seed: string
  importPath: string
  bannedFragment: string
}

const SLOT_GRAPH_SCOPE = [
  'src/features',
  'src/test/fixtures/form-slot-field-shell-boundary',
] as const

const SLOT_MADGE_CHUNK_SIZE = 8

const BANNED_BARREL_SYMBOLS = [
  'FormField',
  'FieldLayout',
  'CompositeGroup',
  'FieldAnatomyRegions',
] as const

function absoluteDashboardModule(relativePath: string): string {
  return path.join(dashboardRoot, relativePath)
}

function scanModuleForFieldShellImports(
  relativePath: string,
  seed: string,
): SlotFieldShellViolation[] {
  const text = readFileSync(absoluteDashboardModule(relativePath), 'utf8')
  const violations: SlotFieldShellViolation[] = []

  for (const fragment of SLOT_FIELD_SHELL_BANNED_FRAGMENTS) {
    const pathImport = new RegExp(`from\\s+['"][^'"]*${fragment.replace('.', '\\.')}`)
    if (pathImport.test(text)) {
      violations.push({
        seed,
        importPath: relativePath,
        bannedFragment: fragment,
      })
    }
  }

  const barrelImportPattern = /import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+['"]@rpg\/ui['"]/g
  for (const match of text.matchAll(barrelImportPattern)) {
    const symbols = match[1] ?? ''
    for (const symbol of BANNED_BARREL_SYMBOLS) {
      if (new RegExp(`\\b${symbol}\\b`).test(symbols)) {
        violations.push({
          seed,
          importPath: `${relativePath} (@rpg/ui barrel: ${symbol})`,
          bannedFragment: 'form-field.tsx',
        })
      }
    }
  }

  return violations
}

/** Slot subgraph: dashboard madge walk plus static import scan (barrel-safe). */
export async function collectSlotFieldShellViolations(
  seedRelatives: readonly string[],
): Promise<SlotFieldShellViolation[]> {
  const violations: SlotFieldShellViolation[] = []
  const seen = new Set<string>()

  for (let index = 0; index < seedRelatives.length; index += SLOT_MADGE_CHUNK_SIZE) {
    const chunk = seedRelatives.slice(index, index + SLOT_MADGE_CHUNK_SIZE)
    const modulePaths = await collectTransitiveModulePaths({
      seeds: chunk,
      scopeDirectoryPrefixes: [...SLOT_GRAPH_SCOPE],
    })

    for (const modulePath of modulePaths) {
      if (
        !modulePath.startsWith('src/features/') &&
        !modulePath.startsWith('src/test/fixtures/form-slot-field-shell-boundary/')
      ) {
        continue
      }

      const seed =
        chunk.find((candidate) => modulePath.startsWith(path.dirname(candidate))) ??
        chunk.find((candidate) => modulePath === candidate) ??
        chunk[0] ??
        modulePath

      for (const violation of scanModuleForFieldShellImports(modulePath, seed)) {
        const key = `${violation.seed}|${violation.importPath}|${violation.bannedFragment}`
        if (seen.has(key)) continue
        seen.add(key)
        violations.push(violation)
      }
    }
  }

  return violations
}
