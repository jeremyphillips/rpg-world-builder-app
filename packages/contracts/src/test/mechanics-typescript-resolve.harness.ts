import { createRequire } from 'node:module'
import path from 'node:path'

import ts from 'typescript'

import {
  isDeepContractsPackageImport,
  PRIVATE_MECHANICS_PATH_MARKERS,
  PUBLIC_CONTENT_ALIASES,
  PUBLIC_RUNTIME_ALIASES,
} from './mechanics-boundary-inventory'
import {
  type ContractsConsumerKey,
  contractsConsumerPackageRoot,
} from './mechanics-package-export-boundary.lib'

type ImportRequest = {
  fileLabel: string
  moduleSpecifier: string
}

export function createConsumerTypeScriptProgram(consumer: ContractsConsumerKey): ts.Program {
  const packageRoot = contractsConsumerPackageRoot(consumer)
  const configPath = ts.findConfigFile(packageRoot, ts.sys.fileExists, 'tsconfig.json')
  if (!configPath) {
    throw new Error(`Unable to locate tsconfig.json for ${consumer}`)
  }
  const configFile = ts.readConfigFile(configPath, ts.sys.readFile)
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, packageRoot)
  return ts.createProgram(parsed.fileNames, parsed.options)
}

function findSourceFile(
  program: ts.Program,
  packageRoot: string,
  relativePath: string,
): ts.SourceFile | undefined {
  const normalizedSuffix = relativePath.replaceAll('\\', '/')
  return program.getSourceFiles().find((file) => {
    const normalizedName = file.fileName.replaceAll('\\', '/')
    const rel = path.relative(packageRoot, normalizedName).replaceAll('\\', '/')
    return rel === normalizedSuffix || normalizedName.endsWith(`/${normalizedSuffix}`)
  })
}

function collectImportSpecifiers(sourceFile: ts.SourceFile): string[] {
  const specifiers: string[] = []

  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      specifiers.push(node.moduleSpecifier.text)
    }
    if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.push(node.moduleSpecifier.text)
    }
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [firstArgument] = node.arguments
      if (firstArgument && ts.isStringLiteral(firstArgument)) {
        specifiers.push(firstArgument.text)
      }
    }
    ts.forEachChild(node, visit)
  }

  visit(sourceFile)
  return specifiers
}

function resolvedPathViolations(
  program: ts.Program,
  packageRoot: string,
  requests: readonly ImportRequest[],
): string[] {
  const violations: string[] = []

  for (const { fileLabel, moduleSpecifier } of requests) {
    const sourceFile = findSourceFile(program, packageRoot, fileLabel)
    if (!sourceFile) {
      violations.push(`${fileLabel}: source file missing from TypeScript program`)
      continue
    }

    const resolved = ts.resolveModuleName(
      moduleSpecifier,
      sourceFile.fileName,
      program.getCompilerOptions(),
      ts.sys,
    )

    if (resolved.resolvedModule === undefined) {
      if (moduleSpecifier.startsWith('@/') || moduleSpecifier.startsWith('@rpg/')) {
        violations.push(`${fileLabel}: unresolved module ${moduleSpecifier}`)
      }
      continue
    }

    const resolvedPath = resolved.resolvedModule.resolvedFileName.replaceAll('\\', '/')

    if (moduleSpecifier.startsWith('@rpg/contracts')) {
      if (isDeepContractsPackageImport(moduleSpecifier)) {
        violations.push(
          `${fileLabel}: resolved deep contracts import ${moduleSpecifier} -> ${resolvedPath}`,
        )
      }
      if (PRIVATE_MECHANICS_PATH_MARKERS.some((marker) => resolvedPath.includes(marker))) {
        violations.push(
          `${fileLabel}: resolved private mechanics path ${moduleSpecifier} -> ${resolvedPath}`,
        )
      }
    }
  }

  return violations
}

export function collectTypeScriptResolvedImportViolations(
  consumer: ContractsConsumerKey,
  seedRelativePaths: readonly string[],
  extraSpecifiersBySeed: Readonly<Record<string, readonly string[]>> = {},
): string[] {
  const packageRoot = contractsConsumerPackageRoot(consumer)
  const program = createConsumerTypeScriptProgram(consumer)

  const requests: ImportRequest[] = []

  for (const relativePath of seedRelativePaths) {
    const sourceFile = findSourceFile(program, packageRoot, relativePath)
    if (!sourceFile) continue

    for (const specifier of collectImportSpecifiers(sourceFile)) {
      requests.push({ fileLabel: relativePath, moduleSpecifier: specifier })
    }
    for (const specifier of extraSpecifiersBySeed[relativePath] ?? []) {
      requests.push({ fileLabel: relativePath, moduleSpecifier: specifier })
    }
  }

  return resolvedPathViolations(program, packageRoot, requests)
}

function contractsPackageJsonPath(consumer: ContractsConsumerKey): string {
  const packageRoot = contractsConsumerPackageRoot(consumer)
  switch (consumer) {
    case 'contracts':
      return path.join(packageRoot, 'package.json')
    case 'catalog':
    case 'ui':
      return path.resolve(packageRoot, '../contracts/package.json')
    case 'api':
    case 'dashboard':
      return path.resolve(packageRoot, '../../packages/contracts/package.json')
    default: {
      const _exhaustive: never = consumer
      return _exhaustive
    }
  }
}

export function assertResolvedContractsAliasParity(consumer: ContractsConsumerKey): string[] {
  const packageRoot = contractsConsumerPackageRoot(consumer)
  const resolveConsumer = createRequire(path.join(packageRoot, 'package.json')).resolve
  const resolveContracts = createRequire(contractsPackageJsonPath(consumer)).resolve

  const violations: string[] = []

  for (const specifier of [...PUBLIC_CONTENT_ALIASES, ...PUBLIC_RUNTIME_ALIASES] as const) {
    const fromConsumer = resolveConsumer(specifier)
    const fromContracts = resolveContracts(specifier)
    if (fromConsumer !== fromContracts) {
      violations.push(
        `${consumer}: ${specifier} consumer=${fromConsumer} contracts=${fromContracts}`,
      )
    }
  }

  return violations
}
