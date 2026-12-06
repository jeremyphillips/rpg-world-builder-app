import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { expect } from 'vitest'

import {
  PRIVATE_MECHANICS_PATH_MARKERS,
  RELATIVE_CONTRACTS_SRC_IMPORT,
} from './mechanics-boundary-inventory'

export {
  BLOCKED_DEEP_CONTENT_PATHS,
  BLOCKED_DEEP_RUNTIME_PATHS,
  EXPORT_SURFACE_MECHANICAL_BARREL_SYMBOLS,
  GRANT_COLLECTOR_PREFIXES,
  isDeepContractsPackageImport,
  PRIVATE_MECHANICS_PATH_MARKERS,
  PUBLIC_CONTENT_ALIASES,
  PUBLIC_ROOT_ALIASES,
  PUBLIC_RUNTIME_ALIASES,
  RELATIVE_CONTRACTS_SRC_IMPORT,
  RETIRED_BARREL_WRITERS,
  RETIRED_GRANT_COLLECTOR_PATHS,
} from './mechanics-boundary-inventory'

const contractsSrcDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export const contractsPackageRoot = path.resolve(contractsSrcDir, '..')

/** Package consumers that must relay the same export map as dashboard/catalog/API. */
export type ContractsConsumerKey = 'contracts' | 'catalog' | 'api' | 'ui' | 'dashboard'

export function contractsConsumerPackageRoot(consumer: ContractsConsumerKey): string {
  switch (consumer) {
    case 'contracts':
      return contractsPackageRoot
    case 'catalog':
      return path.resolve(contractsPackageRoot, '../catalog')
    case 'api':
      return path.resolve(contractsPackageRoot, '../../apps/api')
    case 'ui':
      return path.resolve(contractsPackageRoot, '../ui')
    case 'dashboard':
      return path.resolve(contractsPackageRoot, '../../apps/dashboard')
    default: {
      const _exhaustive: never = consumer
      return _exhaustive
    }
  }
}

export function createContractsConsumerResolver(
  consumer: ContractsConsumerKey,
): (specifier: string) => string {
  const packageRoot = contractsConsumerPackageRoot(consumer)
  return createRequire(path.join(packageRoot, 'package.json')).resolve
}

const IMPORT_SPECIFIER_PATTERN =
  /(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]/g

export function sourceReferencesPrivateMechanicsPath(source: string): boolean {
  if (RELATIVE_CONTRACTS_SRC_IMPORT.test(source)) return true

  for (const match of source.matchAll(IMPORT_SPECIFIER_PATTERN)) {
    const specifier = match[1]
    if (!specifier) continue
    if (PRIVATE_MECHANICS_PATH_MARKERS.some((fragment) => specifier.includes(fragment))) {
      return true
    }
  }

  return false
}

export function expectDeepPathsNotExported(
  resolvePackage: (specifier: string) => string,
  prefixes: readonly string[],
  paths: readonly string[],
) {
  for (const prefix of prefixes) {
    for (const pathSegment of paths) {
      expect(() => resolvePackage(`${prefix}/${pathSegment}`)).toThrow(
        expect.objectContaining({ code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' }),
      )
    }
  }
}

function isPackageExportBoundaryFailure(error: unknown): boolean {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return (error as { code?: string }).code === 'ERR_PACKAGE_PATH_NOT_EXPORTED'
  }
  const message = error instanceof Error ? error.message : String(error)
  return message.includes('ERR_PACKAGE_PATH_NOT_EXPORTED') || message.includes('is not exported')
}

export async function expectDynamicImportNotExported(specifier: string) {
  await expect(import(specifier)).rejects.toSatisfy(isPackageExportBoundaryFailure)
}
