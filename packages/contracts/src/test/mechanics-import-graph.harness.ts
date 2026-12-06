import { readFileSync } from 'node:fs'
import path from 'node:path'

// @ts-expect-error — madge@8 does not ship TypeScript declarations in this workspace.
import madge from 'madge'
import { consumerContractsImportOffenders } from './mechanics-consumer-import-audit.lib'
import { findTransitiveGraphPrivateViolations } from './mechanics-boundary-inventory'
import { contractsPackageRoot } from './mechanics-package-export-boundary.lib'

/** Shared Vitest timeout for madge-backed mechanics import graph arch tests. */
export const MECHANICS_MADGE_GRAPH_TEST_TIMEOUT_MS = 30_000

export {
  findPrivateMechanicsPathViolations,
  findTransitiveGraphPrivateViolations,
  TRANSITIVE_GRAPH_PRIVATE_MARKERS,
} from './mechanics-boundary-inventory'

export const CONTRACTS_CONTENT_MECHANICS_SEEDS = [
  'src/rpg/content/index.ts',
  'src/rpg/content/lib/resolution/envelope-save/save-targeting-binding.ts',
] as const

export const CONTRACTS_RUNTIME_MECHANICS_SEEDS = [
  'src/rpg/runtime/index.ts',
  'src/rpg/runtime/creature/grants/occurrences.ts',
] as const

const RUNTIME_PUBLIC_GRAPH_FORBIDDEN = [
  'character-builder/resolvers/grants/collect-sourced-grants',
  'character-builder/assembly/collect-sourced-grants',
] as const

type MadgeTree = Record<string, string[]>

async function loadDependencyTree(
  packageRoot: string,
  seedRelative: string,
  dependencyFilter?: (filepath: string) => boolean,
): Promise<MadgeTree> {
  const graph = await madge(path.join(packageRoot, seedRelative), {
    baseDir: packageRoot,
    fileExtensions: ['ts', 'tsx'],
    tsConfig: path.join(packageRoot, 'tsconfig.json'),
    dependencyFilter,
  })
  return graph.obj()
}

function transitiveDependencies(tree: MadgeTree, roots: readonly string[]): Set<string> {
  const visited = new Set<string>()
  const queue = [...roots]

  while (queue.length > 0) {
    const node = queue.pop()!
    if (visited.has(node)) continue
    visited.add(node)
    for (const dep of tree[node] ?? []) {
      queue.push(dep)
    }
  }

  return visited
}

export function findLayerViolations(
  tree: MadgeTree,
  roots: readonly string[],
  forbiddenPathSegment: string,
): string[] {
  const violations: string[] = []
  const reachable = transitiveDependencies(tree, roots)

  for (const node of reachable) {
    for (const dep of tree[node] ?? []) {
      if (dep.includes(forbiddenPathSegment)) {
        violations.push(`${node} -> ${dep}`)
      }
    }
  }

  return violations
}

function findForbiddenSegmentViolations(
  dependencies: Iterable<string>,
  segments: readonly string[],
  label: string,
): string[] {
  const violations: string[] = []
  for (const file of dependencies) {
    for (const segment of segments) {
      if (file.includes(segment)) {
        violations.push(`${label}: ${file} (${segment})`)
      }
    }
  }
  return violations
}

const CONTENT_TRANSITIVE_GRAPH_PRIVATE_SEEDS = new Set<string>([
  'src/rpg/content/lib/resolution/envelope-save/save-targeting-binding.ts',
])

export async function collectContractsMechanicsGraphViolations(): Promise<string[]> {
  const violations: string[] = []

  for (const seed of CONTRACTS_CONTENT_MECHANICS_SEEDS) {
    const tree = await loadDependencyTree(contractsPackageRoot, seed)
    const seedReachable = transitiveDependencies(tree, [seed])
    violations.push(
      ...findLayerViolations(tree, [seed], 'src/rpg/runtime/').map(
        (edge) => `content-runtime: ${edge}`,
      ),
    )
    if (CONTENT_TRANSITIVE_GRAPH_PRIVATE_SEEDS.has(seed)) {
      violations.push(
        ...findTransitiveGraphPrivateViolations(seedReachable).map(
          (hit) => `content-transitive-private (${seed}): ${hit}`,
        ),
      )
    }
  }

  for (const seed of CONTRACTS_RUNTIME_MECHANICS_SEEDS) {
    const tree = await loadDependencyTree(contractsPackageRoot, seed)
    const reachable = transitiveDependencies(tree, [seed])
    violations.push(
      ...findForbiddenSegmentViolations(
        reachable,
        RUNTIME_PUBLIC_GRAPH_FORBIDDEN,
        `runtime-retired-collector (${seed})`,
      ),
    )
    violations.push(
      ...findTransitiveGraphPrivateViolations(reachable).map(
        (hit) => `runtime-transitive-private (${seed}): ${hit}`,
      ),
    )
  }

  return violations
}

export async function collectTransitiveDependenciesFromSeeds(
  packageRoot: string,
  seeds: readonly string[],
  dependencyFilter?: (filepath: string) => boolean,
): Promise<Set<string>> {
  const all = new Set<string>()
  for (const seedRelative of seeds) {
    const tree = await loadDependencyTree(packageRoot, seedRelative, dependencyFilter)
    for (const node of transitiveDependencies(tree, [seedRelative])) {
      all.add(node)
    }
  }
  return all
}

function absolutePackagePrefix(packageRoot: string): string {
  const absolute = path.resolve(packageRoot)
  return absolute.endsWith(path.sep) ? absolute : `${absolute}${path.sep}`
}

function resolveGraphNode(packageRoot: string, node: string): string {
  return path.isAbsolute(node) ? path.resolve(node) : path.resolve(packageRoot, node)
}

export async function collectConsumerMechanicsGraphViolations(
  packageRoot: string,
  seeds: readonly string[],
): Promise<string[]> {
  const violations: string[] = []
  const packagePrefix = absolutePackagePrefix(packageRoot)
  const dependencyFilter = (filepath: string) => filepath.startsWith(packagePrefix)

  for (const seed of seeds) {
    const tree = await loadDependencyTree(packageRoot, seed, dependencyFilter)
    const reachable = transitiveDependencies(tree, [seed])

    for (const node of reachable) {
      const absolute = resolveGraphNode(packageRoot, node)
      if (!absolute.startsWith(packagePrefix)) continue
      const source = readFileSync(absolute, 'utf8')
      const label = path.relative(packageRoot, absolute)
      violations.push(...consumerContractsImportOffenders(source, label))
    }
  }

  return violations
}
