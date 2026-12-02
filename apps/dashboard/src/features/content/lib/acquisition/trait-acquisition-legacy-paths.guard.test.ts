import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const repoRoot = fileURLToPath(new URL('../../../../../../..', import.meta.url))

const SCAN_ROOTS = [
  join(repoRoot, 'apps/dashboard/src/features/content/lib/acquisition'),
  join(repoRoot, 'apps/dashboard/src/features/content/lib/creature-traits'),
  join(repoRoot, 'apps/dashboard/src/features/content/monsters/lib/traits'),
  join(repoRoot, 'apps/dashboard/src/features/content/monsters/components/form/traits'),
  join(repoRoot, 'apps/dashboard/src/features/content/species/lib/species-trait-acquisition.ts'),
  join(repoRoot, 'apps/dashboard/src/features/content/species/components/species-traits-tab.tsx'),
  join(repoRoot, 'packages/contracts/src/rpg/content/creature'),
] as const

type ForbiddenPatternRule = {
  id: string
  pattern: RegExp
  pathsOnly?: readonly string[]
}

const FORBIDDEN_PATTERNS: readonly ForbiddenPatternRule[] = [
  {
    id: 'buildPresetFamilyFlatOptions',
    pattern: /\bbuildPresetFamilyFlatOptions\b/,
  },
  {
    id: 'acquisitionGroup',
    pattern: /\bacquisitionGroup\b/,
  },
  {
    id: 'traits-editor overlap filter',
    pattern: /\btemplateIdSet\b/,
  },
  {
    id: 'traits-editor overlap filter (template list in editor)',
    pattern: /listCreatureTraitTemplatesForRuleset/,
    pathsOnly: [
      join(repoRoot, 'apps/dashboard/src/features/content/monsters/components/form/traits'),
    ],
  },
  {
    id: 'consumer preset id subset (presetIds)',
    pattern: /\bpresetIds\s*:/,
  },
  {
    id: 'species light-sensitivity templateId restamp',
    pattern: /defaultTemplateTraitId\(\s*['"]light-sensitivity['"]\s*\)/,
  },
  {
    id: 'species family draft restamp',
    pattern: /createDraftRowFromAcquisitionId\(\s*choice\.acquisitionId/,
    pathsOnly: [
      join(
        repoRoot,
        'apps/dashboard/src/features/content/species/components/species-traits-tab.tsx',
      ),
    ],
  },
  {
    id: 'traits-editor consumer preset overlap filter',
    pattern: /\.filter\(\s*\(item\)\s*=>\s*\{[\s\S]*?startsWith\(\s*['"]preset:/,
    pathsOnly: [
      join(repoRoot, 'apps/dashboard/src/features/content/monsters/components/form/traits'),
    ],
  },
]

function collectProductionFiles(root: string): string[] {
  const stats = statSync(root)
  if (stats.isFile()) {
    if (!/\.(ts|tsx)$/.test(root)) return []
    if (root.endsWith('.test.ts') || root.endsWith('.test.tsx')) return []
    if (root.endsWith('.stories.tsx')) return []
    return [root]
  }

  const files: string[] = []
  for (const entry of readdirSync(root)) {
    const fullPath = join(root, entry)
    const entryStats = statSync(fullPath)
    if (entryStats.isDirectory()) {
      files.push(...collectProductionFiles(fullPath))
      continue
    }
    if (!/\.(ts|tsx)$/.test(entry)) continue
    if (entry.endsWith('.test.ts') || entry.endsWith('.test.tsx')) continue
    if (entry.endsWith('.stories.tsx')) continue
    files.push(fullPath)
  }
  return files
}

function pathMatchesScope(filePath: string, scope: readonly string[] | undefined): boolean {
  if (!scope) return true
  return scope.some((allowed) => filePath === allowed || filePath.startsWith(`${allowed}/`))
}

describe('trait acquisition legacy path guard', () => {
  it('keeps removed acquisition menu builders and host-specific filters out of production', () => {
    const violations: string[] = []

    for (const root of SCAN_ROOTS) {
      for (const file of collectProductionFiles(root)) {
        const rel = relative(repoRoot, file)
        const source = readFileSync(file, 'utf8')

        for (const rule of FORBIDDEN_PATTERNS) {
          if (!pathMatchesScope(file, rule.pathsOnly)) continue
          if (!rule.pattern.test(source)) continue
          violations.push(`${rel}: ${rule.id}`)
        }
      }
    }

    expect(violations).toEqual([])
  })
})
