/**
 * Single source of truth for mechanics ownership export/import boundary inventories.
 * Shared by export-surface, resolved-package-export-boundary, and consumer arch tests.
 */

export const PUBLIC_CONTENT_ALIASES = [
  '@rpg/contracts/content',
  '@rpg/contracts/rpg/content',
] as const

export const PUBLIC_RUNTIME_ALIASES = [
  '@rpg/contracts/runtime',
  '@rpg/contracts/rpg/runtime',
] as const

export const PUBLIC_ROOT_ALIASES = ['@rpg/contracts'] as const

/** Symbols that must not appear on public contracts barrels (export-surface mechanical guard). */
export const EXPORT_SURFACE_MECHANICAL_BARREL_SYMBOLS = [
  'createMechanicalDefinition',
  'getRegisteredPresetFamilyHandle',
  'isFixedAreaSaveFamily',
  'parsePublishConfigForRegistration',
  'registerMechanicalDefinition',
  'resolveActionDisplayName',
  'resolveActionNameAuthority',
  'registerSaveMechanicalDescriptor',
  'envelopeSaveTargetingBinding',
  'deriveEnvelopeSaveAuthoringBinding',
  'envelopeSaveAuthoringPaths',
  'qualifyEnvelopeSaveAuthoringRowPath',
  'SaveTargetingBinding',
] as const

/** Retired registration / envelope writers probed in resolved export-boundary tests. */
export const RETIRED_BARREL_WRITERS = [
  'registerFixedAreaSaveFamily',
  'registerMechanicalDefinition',
  'registerSaveMechanicalDescriptor',
  'registerSaveMechanicalDescriptors',
  'createMechanicalDefinition',
  'getRegisteredPresetFamilyHandle',
  'parsePublishConfigForRegistration',
  'envelopeSaveTargetingBinding',
  'deriveEnvelopeSaveAuthoringBinding',
] as const

export const BLOCKED_DEEP_CONTENT_PATHS = [
  'lib/resolution/envelope-save/normalize-save-resolution',
  'lib/resolution/envelope-save/resolve-envelope-save-capability',
  'lib/resolution/envelope-save/save-mechanical-descriptor',
  'lib/resolution/envelope-save/save-targeting-binding',
  'naming/resolve-action-display-name',
  'preset-family/define-family',
  'preset-family/mechanical-definition-registry',
] as const

export const BLOCKED_DEEP_RUNTIME_PATHS = [
  'monster/presentation/resolve-action-stat-block-rules-facing',
  'monster/action/resolve-monster-action-identity',
  'monster/action/resolve-action-display-name',
  'facing/resolve-trait-facing',
  'creature/grants/resolve-grant-rules-prose',
  'character-builder/resolvers/grants/collect-sourced-grants',
] as const

export const RETIRED_GRANT_COLLECTOR_PATHS = [
  'character-builder/resolvers/grants/collect-sourced-grants',
  'rpg/runtime/character-builder/assembly/collect-sourced-grants',
] as const

export const GRANT_COLLECTOR_PREFIXES = [...PUBLIC_RUNTIME_ALIASES, ...PUBLIC_ROOT_ALIASES] as const

/** Package-export and consumer static import markers (includes public binding file paths). */
export const PRIVATE_MECHANICS_PATH_MARKERS = [
  ...new Set([
    ...BLOCKED_DEEP_CONTENT_PATHS,
    ...BLOCKED_DEEP_RUNTIME_PATHS,
    ...RETIRED_GRANT_COLLECTOR_PATHS,
  ]),
] as const

/**
 * Madge transitive-closure markers from mechanics graph seeds.
 * Subset of {@link PRIVATE_MECHANICS_PATH_MARKERS}: paths that must not appear on the
 * closure from focused mechanics seeds. The full `src/rpg/content/index.ts` barrel may still
 * reach other blocked-deep modules (preset-family registry, envelope normalization); those
 * stay on export-map `BLOCKED_DEEP_*` / consumer import audits instead.
 */
export const TRANSITIVE_GRAPH_PRIVATE_MARKERS = [
  'lib/resolution/envelope-save/normalize-save-resolution',
  'lib/resolution/envelope-save/resolve-envelope-save-capability',
  'character-builder/resolvers/grants/collect-sourced-grants',
  'character-builder/assembly/collect-sourced-grants',
] as const

export function findTransitiveGraphPrivateViolations(dependencies: Iterable<string>): string[] {
  const violations: string[] = []
  for (const file of dependencies) {
    for (const marker of TRANSITIVE_GRAPH_PRIVATE_MARKERS) {
      if (file.includes(marker)) {
        violations.push(`${file} (${marker})`)
      }
    }
  }
  return violations
}

export const DEEP_CONTRACTS_SUBPATH =
  /^@rpg\/contracts\/(?:src\/|rpg\/(?:content|runtime)\/.+|(?:content|runtime)\/.+)/

export const RELATIVE_CONTRACTS_SRC_IMPORT =
  /(?:from|import)\s+['"](?:\.\.\/)+packages\/contracts\/src\//

const DYNAMIC_IMPORT_PATTERN = /import\s*\(\s*(?:`([^`]+)`|'([^']+)'|"([^"]+)")/g

/** Production `import()` of blocked @rpg/contracts deep paths (static string or template with no holes). */
export function dynamicContractsImportOffenders(source: string, fileLabel: string): string[] {
  const offenders: string[] = []
  for (const match of source.matchAll(DYNAMIC_IMPORT_PATTERN)) {
    const specifier = match[1] ?? match[2] ?? match[3]
    if (!specifier?.startsWith('@rpg/contracts')) continue
    if (specifier.includes('${')) {
      offenders.push(`${fileLabel}: dynamic import template with interpolation (${specifier})`)
      continue
    }
    if (isDeepContractsPackageImport(specifier)) {
      offenders.push(`${fileLabel}: dynamic import ${specifier}`)
      continue
    }
    if (PRIVATE_MECHANICS_PATH_MARKERS.some((marker) => specifier.includes(marker))) {
      offenders.push(`${fileLabel}: dynamic import private path ${specifier}`)
    }
  }
  return offenders
}

export function isDeepContractsPackageImport(specifier: string): boolean {
  return DEEP_CONTRACTS_SUBPATH.test(specifier)
}

export function findPrivateMechanicsPathViolations(dependencies: Iterable<string>): string[] {
  const violations: string[] = []
  for (const file of dependencies) {
    for (const marker of PRIVATE_MECHANICS_PATH_MARKERS) {
      if (file.includes(marker)) {
        violations.push(`${file} (${marker})`)
      }
    }
  }
  return violations
}
