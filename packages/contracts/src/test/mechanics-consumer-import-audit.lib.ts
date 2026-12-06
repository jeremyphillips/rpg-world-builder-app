import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

import {
  dynamicContractsImportOffenders,
  isDeepContractsPackageImport,
  PRIVATE_MECHANICS_PATH_MARKERS,
  RELATIVE_CONTRACTS_SRC_IMPORT,
} from './mechanics-boundary-inventory'

const IMPORT_SPECIFIER = /(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]/g

/** Downstream packages — @rpg/contracts deep imports and relative src bypasses only. */
export function consumerContractsImportOffenders(source: string, fileLabel: string): string[] {
  const offenders: string[] = []
  if (RELATIVE_CONTRACTS_SRC_IMPORT.test(source)) {
    offenders.push(`${fileLabel}: relative packages/contracts/src import`)
  }

  for (const match of source.matchAll(IMPORT_SPECIFIER)) {
    const specifier = match[1]
    if (!specifier?.startsWith('@rpg/contracts')) continue
    if (isDeepContractsPackageImport(specifier)) {
      offenders.push(`${fileLabel}: ${specifier}`)
    }
    if (PRIVATE_MECHANICS_PATH_MARKERS.some((marker) => specifier.includes(marker))) {
      offenders.push(`${fileLabel}: private mechanics package import ${specifier}`)
    }
  }

  offenders.push(...dynamicContractsImportOffenders(source, fileLabel))

  return offenders
}

export function contractsImportOffenders(source: string, fileLabel: string): string[] {
  return consumerContractsImportOffenders(source, fileLabel)
}

export function auditContractsImportsInFiles(
  packageRoot: string,
  relativePaths: readonly string[],
): string[] {
  return relativePaths.flatMap((relativePath) => {
    const source = readFileSync(path.join(packageRoot, relativePath), 'utf8')
    return consumerContractsImportOffenders(source, relativePath)
  })
}

function productionSourceFiles(directory: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(directory)) {
    if (entry === 'node_modules' || entry === 'dist') continue
    const filePath = path.join(directory, entry)
    if (statSync(filePath).isDirectory()) {
      files.push(...productionSourceFiles(filePath))
      continue
    }
    if (!/\.(ts|tsx)$/.test(entry)) continue
    if (/\.(test|integration\.test|stories)\.(ts|tsx)$/.test(entry)) continue
    files.push(filePath)
  }
  return files
}

export function auditProductionContractsImports(
  packageRoot: string,
  relativeSrc = 'src',
): string[] {
  const root = path.join(packageRoot, relativeSrc)
  return productionSourceFiles(root).flatMap((filePath) => {
    const source = readFileSync(filePath, 'utf8')
    const label = path.relative(packageRoot, filePath)
    return consumerContractsImportOffenders(source, label)
  })
}
