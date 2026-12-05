/**
 * Declarative ESLint guards for dashboard component subsystems (consumption tiers).
 * Shared by master-detail and character-builder — subsystem-specific overlays stay in eslint.config.js.
 */

const defaultTestStoryIgnores = ['**/*.{test,integration.test,stories}.{ts,tsx}']

/**
 * @param {string} root e.g. src/features/content/components/master-detail
 */
export function subsystemPathGlobFromRoot(root) {
  const componentsIdx = root.indexOf('/components/')
  if (componentsIdx >= 0) {
    return `**/${root.slice(componentsIdx + 1)}`
  }
  return `**/${root.replace(/^src\//, '')}`
}

/**
 * @param {object} config
 * @param {string} config.id
 * @param {string} config.root
 * @param {string} config.barrelAlias
 * @param {string[]} config.families
 * @param {string[]} [config.rootPublicModules]
 * @param {string[]} [config.rootSubsystemInternalModules]
 * @param {string} [config.externalDeepImportMessage]
 * @param {string} [config.internalBarrelMessage]
 * @param {string} [config.familyInternalMessage]
 */
export function createSubsystemBoundaryGuards(config) {
  const {
    id,
    root,
    barrelAlias,
    families,
    rootPublicModules = [],
    rootSubsystemInternalModules = [],
    externalDeepImportMessage,
    internalBarrelMessage,
    familyInternalMessage,
  } = config

  const subsystemGlob = subsystemPathGlobFromRoot(root)
  const subsystemIndexPath = `${root}/index.ts`

  const resolvedExternalDeepMessage =
    externalDeepImportMessage ??
    `Import ${id} components through the subsystem index, not family or internal modules.`

  const resolvedInternalBarrelMessage =
    internalBarrelMessage ??
    `${id} family modules import siblings through relative paths — do not import the subsystem barrel from inside the subsystem.`

  const resolvedFamilyInternalMessage =
    familyInternalMessage ??
    `${id} families do not import another family's internal modules — use public family entrypoints.`

  const familyDeepGroups = families.flatMap((family) => [
    `${subsystemGlob}/${family}/**`,
    `${subsystemGlob}/${family}`,
    `${subsystemGlob}/${family}.*`,
  ])

  const rootPublicGroups = rootPublicModules.flatMap((stem) => [
    `${subsystemGlob}/${stem}`,
    `${subsystemGlob}/${stem}.*`,
  ])

  const rootInternalGroups = rootSubsystemInternalModules.flatMap((stem) => [
    `${subsystemGlob}/${stem}`,
    `${subsystemGlob}/${stem}.*`,
  ])

  const externalDeepImportPatterns = [
    {
      group: [
        `${subsystemGlob}/**/internal/**`,
        ...familyDeepGroups,
        ...rootPublicGroups,
        ...rootInternalGroups,
      ],
      message: resolvedExternalDeepMessage,
    },
  ]

  const barrelAliasPatterns = [barrelAlias, `${barrelAlias}/index`, `${barrelAlias}/index.ts`]

  const crossFamilyInternalPatterns = families.flatMap((family) => ({
    group: [`${subsystemGlob}/${family}/internal/**`, ...relativeDepthGlobs(family, 'internal')],
    message: resolvedFamilyInternalMessage,
  }))

  /**
   * @param {object} options
   * @param {string[]} options.files
   * @param {string[]} [options.ignores]
   * @param {{ paths?: object[], patterns?: object[] }} [options.extraRuleOptions]
   * @param {{ paths?: object[], patterns?: object[] }} [options.mergeRuleOptions]
   * @param {object[]} [options.externalDeepPatterns] override default external deep-ban group
   */
  function buildConsumerImportGuard({
    files,
    ignores = [],
    extraRuleOptions = {},
    mergeRuleOptions = {},
    externalDeepPatterns = externalDeepImportPatterns,
  }) {
    const mergePaths = mergeRuleOptions.paths ?? []
    const mergePatterns = mergeRuleOptions.patterns ?? []
    const extraPaths = extraRuleOptions.paths ?? []
    const extraPatterns = extraRuleOptions.patterns ?? []

    const mergedPaths = [...mergePaths, ...extraPaths]
    const mergedPatterns = [...mergePatterns, ...externalDeepPatterns, ...extraPatterns]

    return {
      files,
      ignores: [...defaultTestStoryIgnores, ...ignores],
      rules: {
        '@typescript-eslint/no-restricted-imports': [
          'error',
          {
            paths: mergedPaths,
            patterns: mergedPatterns,
          },
        ],
      },
    }
  }

  /**
   * @param {object} options
   * @param {string[]} [options.ignores]
   * @param {{ paths?: object[], patterns?: object[] }} [options.extraRuleOptions]
   * @param {{ paths?: object[], patterns?: object[] }} [options.mergeRuleOptions]
   */
  function buildInsiderImportGuard({
    ignores = [],
    extraRuleOptions = {},
    mergeRuleOptions = {},
  } = {}) {
    const mergePaths = mergeRuleOptions.paths ?? []
    const mergePatterns = mergeRuleOptions.patterns ?? []
    const extraPaths = extraRuleOptions.paths ?? []
    const extraPatterns = extraRuleOptions.patterns ?? []

    const internalBarrelPatterns = [
      {
        group: [...barrelAliasPatterns, `${subsystemGlob}/index`, `${subsystemGlob}/index.ts`],
        message: resolvedInternalBarrelMessage,
      },
    ]

    return {
      files: [`${root}/**/*.{ts,tsx}`],
      ignores: [...defaultTestStoryIgnores, subsystemIndexPath, ...ignores],
      rules: {
        '@typescript-eslint/no-restricted-imports': [
          'error',
          {
            paths: [
              ...mergePaths,
              {
                name: barrelAlias,
                message: resolvedInternalBarrelMessage,
              },
              ...extraPaths,
            ],
            patterns: [
              ...mergePatterns,
              ...internalBarrelPatterns,
              ...extraPatterns,
              ...crossFamilyInternalPatterns,
            ],
          },
        ],
      },
    }
  }

  /** Deep import patterns excluding one family (for bounded story allowlists). */
  function externalDeepImportPatternsExcludingFamilies(excludedFamilies) {
    const excluded = new Set(excludedFamilies)
    const filteredFamilies = families.filter((family) => !excluded.has(family))
    const filteredFamilyDeepGroups = filteredFamilies.flatMap((family) => [
      `${subsystemGlob}/${family}/**`,
      `${subsystemGlob}/${family}`,
      `${subsystemGlob}/${family}.*`,
    ])

    return [
      {
        group: [
          `${subsystemGlob}/**/internal/**`,
          ...filteredFamilyDeepGroups,
          ...rootPublicGroups,
          ...rootInternalGroups,
        ],
        message: resolvedExternalDeepMessage,
      },
    ]
  }

  return {
    id,
    root,
    barrelAlias,
    subsystemGlob,
    subsystemIndexPath,
    messages: {
      externalDeepImport: resolvedExternalDeepMessage,
      internalBarrel: resolvedInternalBarrelMessage,
      familyInternal: resolvedFamilyInternalMessage,
    },
    externalDeepImportPatterns,
    barrelAliasPatterns,
    crossFamilyInternalPatterns,
    buildConsumerImportGuard,
    buildInsiderImportGuard,
    externalDeepImportPatternsExcludingFamilies,
  }
}

/**
 * @param {string} family
 * @param {string} segment e.g. internal
 */
function relativeDepthGlobs(family, segment) {
  return [
    `../${family}/${segment}/**`,
    `../../${family}/${segment}/**`,
    `../../../${family}/${segment}/**`,
    `../../../../${family}/${segment}/**`,
  ]
}

/**
 * Deep family/internal bans for allowlisted barrel re-exporters (feature index, dashboard bridges).
 * Replaces ignoring those files on the outside consumer guard, which also disabled deep bans.
 *
 * @param {object} options
 * @param {string[]} options.files
 * @param {object[]} options.deepBanPatterns
 * @param {{ paths?: object[], patterns?: object[] }} [options.extraRuleOptions]
 */
export function buildBarrelReexporterGuard({ files, deepBanPatterns, extraRuleOptions = {} }) {
  const extraPaths = extraRuleOptions.paths ?? []
  const extraPatterns = extraRuleOptions.patterns ?? []

  return {
    files,
    ignores: defaultTestStoryIgnores,
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: extraPaths,
          patterns: [...deepBanPatterns, ...extraPatterns],
        },
      ],
    },
  }
}

/**
 * Ban a subsystem barrel when outsiders must use a preferred public alias (e.g. dashboard UI bridge).
 *
 * @param {object} options
 * @param {string} options.barrelAlias
 * @param {string[]} options.barrelAliasPatterns
 * @param {string} options.preferredAlias
 * @param {string} options.message
 */
export function buildPreferredPublicAliasBarrelRestriction({
  barrelAlias,
  barrelAliasPatterns,
  preferredAlias,
  message,
}) {
  const resolvedMessage =
    message ??
    `Import table-builder through ${preferredAlias}, not the subsystem barrel or deep paths.`

  return {
    paths: [
      {
        name: barrelAlias,
        message: resolvedMessage,
      },
    ],
    patterns: [
      {
        group: barrelAliasPatterns,
        message: resolvedMessage,
      },
    ],
  }
}

/**
 * @param {string} root e.g. src/features/content/lib/table-builder
 * @param {string} message
 */
export function buildLibPrivateDeepImportPatterns(root, message) {
  const libGlob = subsystemPathGlobFromRoot(root)

  return [
    {
      group: [`${libGlob}/*`, `${libGlob}/*/**`],
      message,
    },
  ]
}

/**
 * Flat ESLint replaces same-named rule options per file — merge before a scoped overlay guard.
 *
 * @param {Array<{ paths?: object[], patterns?: object[] }>} optionSets
 */
export function mergeRestrictedImportOptions(...optionSets) {
  const dedupeByKey = (items) => {
    const seen = new Set()
    return items.filter((item) => {
      const key = JSON.stringify(item)
      if (seen.has(key)) {
        return false
      }
      seen.add(key)
      return true
    })
  }

  return {
    paths: dedupeByKey(optionSets.flatMap((options) => options.paths ?? [])),
    patterns: dedupeByKey(optionSets.flatMap((options) => options.patterns ?? [])),
  }
}
