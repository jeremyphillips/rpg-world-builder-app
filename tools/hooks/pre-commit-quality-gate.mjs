#!/usr/bin/env node
/**
 * Pre-commit quality: staged package ESLint (working-tree contents) and
 * conditional pnpm typecheck:affected. Invoked from gate:pre-commit:quality.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  buildStagedEslintPlan,
  expandWorkspacePackageRoots,
  packageHasEslintLintScript,
  readWorkspacePackagePatterns,
  stagedPathsAffectTypes,
} from './pre-commit-quality-gate.lib.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

/**
 * @returns {string[]}
 */
function listStagedPaths() {
  const result = spawnSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACMR'], {
    cwd: repoRoot,
    encoding: 'utf8',
  })
  if (result.status !== 0) {
    console.error(result.stderr || 'git diff --cached failed')
    process.exit(result.status === null ? 2 : result.status)
  }
  return (result.stdout ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

/**
 * @param {string} packageRoot
 * @returns {boolean}
 */
function loadPackageHasLint(packageRoot) {
  const packageJsonPath = join(repoRoot, packageRoot, 'package.json')
  if (!existsSync(packageJsonPath)) return false
  try {
    const parsed = JSON.parse(readFileSync(packageJsonPath, 'utf8'))
    return packageHasEslintLintScript(parsed)
  } catch (err) {
    console.error(
      `pre-commit-quality: failed to read or parse ${packageJsonPath}:`,
      err instanceof Error ? err.message : err,
    )
    process.exit(1)
  }
}

/**
 * @param {string} packageRoot
 * @param {{ mode: 'whole' | 'files', paths: string[] }} target
 * @returns {number}
 */
function runPackageEslint(packageRoot, target) {
  const cwd = join(repoRoot, packageRoot)
  /** @type {string[]} */
  const eslintArgs = ['exec', 'eslint']
  if (target.mode === 'whole') {
    eslintArgs.push('.')
  } else {
    eslintArgs.push(...target.paths)
  }

  const label =
    target.mode === 'whole'
      ? `${packageRoot} (whole package — config/manifest staged)`
      : `${packageRoot} (${target.paths.length} staged file(s))`
  console.log(`pre-commit-quality: eslint ${label}`)

  const result = spawnSync('pnpm', eslintArgs, {
    cwd,
    encoding: 'utf8',
    stdio: 'inherit',
  })
  if (result.status !== 0) {
    return result.status === null ? 2 : result.status
  }
  return 0
}

function main() {
  const stagedPaths = listStagedPaths()
  if (stagedPaths.length === 0) {
    console.log('pre-commit-quality: no staged paths — skip')
    return
  }

  const patterns = readWorkspacePackagePatterns(repoRoot)
  const packageRoots = expandWorkspacePackageRoots(repoRoot, patterns)
  const plan = buildStagedEslintPlan(stagedPaths, packageRoots, loadPackageHasLint)

  for (const [packageRoot, target] of [...plan.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const code = runPackageEslint(packageRoot, target)
    if (code !== 0) {
      console.error(`pre-commit-quality: ESLint failed in ${packageRoot}`)
      process.exit(code)
    }
  }

  if (stagedPathsAffectTypes(stagedPaths)) {
    console.log('pre-commit-quality: pnpm typecheck:affected')
    const typecheck = spawnSync('pnpm', ['typecheck:affected'], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: 'inherit',
    })
    if (typecheck.status !== 0) {
      console.error('pre-commit-quality: typecheck:affected failed')
      process.exit(typecheck.status === null ? 2 : typecheck.status)
    }
  } else {
    console.log('pre-commit-quality: no staged type-bearing paths — skip typecheck')
  }
}

main()
