/**
 * @rpg/contracts/test/mechanics-boundary — shared enforcement kit for consumer arch tests.
 */
export {
  BLOCKED_DEEP_CONTENT_PATHS,
  BLOCKED_DEEP_RUNTIME_PATHS,
  DEEP_CONTRACTS_SUBPATH,
  EXPORT_SURFACE_MECHANICAL_BARREL_SYMBOLS,
  GRANT_COLLECTOR_PREFIXES,
  PRIVATE_MECHANICS_PATH_MARKERS,
  PUBLIC_CONTENT_ALIASES,
  PUBLIC_ROOT_ALIASES,
  PUBLIC_RUNTIME_ALIASES,
  RELATIVE_CONTRACTS_SRC_IMPORT,
  RETIRED_BARREL_WRITERS,
  RETIRED_GRANT_COLLECTOR_PATHS,
  TRANSITIVE_GRAPH_PRIVATE_MARKERS,
  dynamicContractsImportOffenders,
  findPrivateMechanicsPathViolations,
  findTransitiveGraphPrivateViolations,
  isDeepContractsPackageImport,
} from './mechanics-boundary-inventory'

export {
  auditContractsImportsInFiles,
  auditProductionContractsImports,
  consumerContractsImportOffenders,
  contractsImportOffenders,
} from './mechanics-consumer-import-audit.lib'

export {
  CONTRACTS_CONTENT_MECHANICS_SEEDS,
  CONTRACTS_RUNTIME_MECHANICS_SEEDS,
  MECHANICS_MADGE_GRAPH_TEST_TIMEOUT_MS,
  collectConsumerMechanicsGraphViolations,
  collectContractsMechanicsGraphViolations,
  collectTransitiveDependenciesFromSeeds,
  findLayerViolations,
} from './mechanics-import-graph.harness'

export {
  createContractsConsumerResolver,
  contractsConsumerPackageRoot,
  contractsPackageRoot,
  expectDeepPathsNotExported,
  expectDynamicImportNotExported,
  type ContractsConsumerKey,
} from './mechanics-package-export-boundary.lib'

export {
  assertResolvedContractsAliasParity,
  collectTypeScriptResolvedImportViolations,
  createConsumerTypeScriptProgram,
} from './mechanics-typescript-resolve.harness'
