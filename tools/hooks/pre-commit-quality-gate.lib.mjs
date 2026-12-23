/**
 * Map staged paths to workspace ESLint runs for the pre-commit quality gate.
 * Staged lint uses each package's flat config (cwd = package root). After
 * lint-staged, ESLint reads working-tree file contents for staged paths.
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { basename, join, relative } from 'node:path'

const LINTABLE_SOURCE = /\.(ts|tsx|js|mjs|cjs)$/
const ESLINT_CONFIG = /^eslint\.config\./
const TSCONFIG = /^tsconfig(\..+)?\.json$/

/**
 * @param {string} path
 * @returns {boolean}
 */
export function isLintableSourceFile(path) {
  return LINTABLE_SOURCE.test(path)
}

/**
 * @param {string} path
 * @returns {boolean}
 */
export function isEslintConfigStagedPath(path) {
  const base = basename(path)
  return ESLINT_CONFIG.test(base)
}

/**
 * @param {string} path
 * @returns {boolean}
 */
export function isPackageJsonStagedPath(path) {
  return basename(path) === 'package.json'
}

/**
 * @param {string} path
 * @returns {boolean}
 */
export function isTsconfigStagedPath(path) {
  return TSCONFIG.test(basename(path))
}

/**
 * Whole-package ESLint when ESLint/tsconfig/package manifest inputs change.
 *
 * @param {string} path
 * @returns {boolean}
 */
export function triggersWholePackageLint(path) {
  return (
    isEslintConfigStagedPath(path) || isPackageJsonStagedPath(path) || isTsconfigStagedPath(path)
  )
}

/**
 * @param {string} path
 * @returns {boolean}
 */
export function stagedPathAffectsTypes(path) {
  const normalized = path.replace(/\\/g, '/')
  if (/\.(ts|tsx)$/.test(normalized)) return true
  if (isPackageJsonStagedPath(normalized)) return true
  if (isTsconfigStagedPath(normalized)) return true
  return false
}

/**
 * @param {readonly string[]} stagedPaths
 * @returns {boolean}
 */
export function stagedPathsAffectTypes(stagedPaths) {
  return stagedPaths.some(stagedPathAffectsTypes)
}

/**
 * @param {string} repoRoot
 * @returns {string[]}
 */
export function readWorkspacePackagePatterns(repoRoot) {
  const workspaceFile = join(repoRoot, 'pnpm-workspace.yaml')
  const text = readFileSync(workspaceFile, 'utf8')
  /** @type {string[]} */
  const patterns = []
  let inPackages = false
  for (const line of text.split('\n')) {
    if (/^packages:\s*$/.test(line)) {
      inPackages = true
      continue
    }
    if (inPackages) {
      if (!line.startsWith(' ') && line.trim() !== '') break
      const match = line.match(/^\s+-\s+'?([^']+)'?\s*$/)
      if (match) patterns.push(match[1])
    }
  }
  return patterns
}

/**
 * @param {string} repoRoot
 * @param {readonly string[]} patterns
 * @returns {string[]}
 */
export function expandWorkspacePackageRoots(repoRoot, patterns) {
  /** @type {string[]} */
  const roots = []
  for (const pattern of patterns) {
    if (pattern.endsWith('/*')) {
      const parent = join(repoRoot, pattern.slice(0, -2))
      if (!existsSync(parent)) continue
      for (const name of readdirSync(parent)) {
        const dir = join(parent, name)
        try {
          if (statSync(dir).isDirectory() && existsSync(join(dir, 'package.json'))) {
            roots.push(relative(repoRoot, dir).replace(/\\/g, '/'))
          }
        } catch {
          // skip inaccessible entries
        }
      }
      continue
    }
    const dir = join(repoRoot, pattern)
    if (existsSync(join(dir, 'package.json'))) {
      roots.push(pattern.replace(/\\/g, '/'))
    }
  }
  return [...roots].sort((a, b) => b.length - a.length)
}

/**
 * @param {string} filePath
 * @param {readonly string[]} packageRootsLongestFirst
 * @returns {string | null}
 */
export function resolvePackageRootForPath(filePath, packageRootsLongestFirst) {
  const normalized = filePath.replace(/\\/g, '/')
  for (const root of packageRootsLongestFirst) {
    if (normalized === root || normalized.startsWith(`${root}/`)) {
      return root
    }
  }
  return null
}

/**
 * @param {unknown} packageJson
 * @returns {boolean}
 */
export function packageHasEslintLintScript(packageJson) {
  if (!packageJson || typeof packageJson !== 'object') return false
  const scripts = /** @type {{ scripts?: Record<string, string> }} */ (packageJson).scripts
  return scripts?.lint === 'eslint .'
}

/**
 * @typedef {{ mode: 'whole' | 'files', paths: string[] }} PackageEslintTarget
 */

/**
 * @param {readonly string[]} stagedPaths
 * @param {readonly string[]} packageRootsLongestFirst
 * @param {(packageRoot: string) => boolean} packageHasLint
 * @returns {Map<string, PackageEslintTarget>}
 */
export function buildStagedEslintPlan(stagedPaths, packageRootsLongestFirst, packageHasLint) {
  /** @type {Map<string, { whole: boolean, files: Set<string> }>} */
  const acc = new Map()

  for (const staged of stagedPaths) {
    const normalized = staged.replace(/\\/g, '/')
    const packageRoot = resolvePackageRootForPath(normalized, packageRootsLongestFirst)
    if (!packageRoot || !packageHasLint(packageRoot)) continue

    let entry = acc.get(packageRoot)
    if (!entry) {
      entry = { whole: false, files: new Set() }
      acc.set(packageRoot, entry)
    }

    if (triggersWholePackageLint(normalized)) {
      entry.whole = true
      continue
    }

    if (isLintableSourceFile(normalized)) {
      const rel = normalized.startsWith(`${packageRoot}/`)
        ? normalized.slice(packageRoot.length + 1)
        : normalized
      entry.files.add(rel)
    }
  }

  /** @type {Map<string, PackageEslintTarget>} */
  const plan = new Map()
  for (const [packageRoot, entry] of acc) {
    if (entry.whole) {
      plan.set(packageRoot, { mode: 'whole', paths: [] })
    } else if (entry.files.size > 0) {
      plan.set(packageRoot, { mode: 'files', paths: [...entry.files].sort() })
    }
  }
  return plan
}
