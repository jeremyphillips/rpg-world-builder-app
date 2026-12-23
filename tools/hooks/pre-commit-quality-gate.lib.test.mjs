import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

import {
  buildStagedEslintPlan,
  expandWorkspacePackageRoots,
  isLintableSourceFile,
  packageHasEslintLintScript,
  resolvePackageRootForPath,
  stagedPathAffectsTypes,
  stagedPathsAffectTypes,
  triggersWholePackageLint,
} from './pre-commit-quality-gate.lib.mjs'

const packageRoots = [
  'apps/dashboard',
  'packages/contracts',
  'packages/ui',
  'tools/vocab/term-audit',
  'tools/bench',
].sort((a, b) => b.length - a.length)

const hasLint = (root) =>
  [
    'apps/dashboard',
    'packages/contracts',
    'packages/ui',
    'tools/vocab/term-audit',
    'tools/bench',
  ].includes(root)

describe('resolvePackageRootForPath', () => {
  it('prefers nested workspace packages over parent globs', () => {
    expect(resolvePackageRootForPath('tools/vocab/term-audit/src/run.ts', packageRoots)).toBe(
      'tools/vocab/term-audit',
    )
    expect(resolvePackageRootForPath('apps/dashboard/src/App.tsx', packageRoots)).toBe(
      'apps/dashboard',
    )
  })
})

describe('triggersWholePackageLint', () => {
  it('flags eslint config, package.json, and tsconfig paths', () => {
    expect(triggersWholePackageLint('packages/contracts/eslint.config.js')).toBe(true)
    expect(triggersWholePackageLint('apps/dashboard/package.json')).toBe(true)
    expect(triggersWholePackageLint('packages/ui/tsconfig.build.json')).toBe(true)
    expect(triggersWholePackageLint('packages/ui/src/button.tsx')).toBe(false)
  })
})

describe('stagedPathsAffectTypes', () => {
  it('includes ts/tsx, tsconfig, and package.json only', () => {
    expect(stagedPathAffectsTypes('docs/readme.md')).toBe(false)
    expect(stagedPathAffectsTypes('packages/contracts/src/foo.ts')).toBe(true)
    expect(stagedPathsAffectTypes(['docs/foo.md'])).toBe(false)
    expect(stagedPathsAffectTypes(['apps/api/package.json'])).toBe(true)
  })
})

describe('packageHasEslintLintScript', () => {
  it('requires the canonical eslint . script', () => {
    expect(packageHasEslintLintScript({ scripts: { lint: 'eslint .' } })).toBe(true)
    expect(packageHasEslintLintScript({ scripts: { lint: 'eslint src' } })).toBe(false)
    expect(packageHasEslintLintScript({})).toBe(false)
  })
})

describe('buildStagedEslintPlan', () => {
  it('maps staged sources to per-package file lists', () => {
    const plan = buildStagedEslintPlan(
      ['packages/contracts/src/a.ts', 'packages/ui/src/b.tsx'],
      packageRoots,
      hasLint,
    )
    expect(plan.get('packages/contracts')).toEqual({
      mode: 'files',
      paths: ['src/a.ts'],
    })
    expect(plan.get('packages/ui')).toEqual({
      mode: 'files',
      paths: ['src/b.tsx'],
    })
  })

  it('lints the whole package when only config paths are staged', () => {
    const plan = buildStagedEslintPlan(['apps/dashboard/eslint.config.js'], packageRoots, hasLint)
    expect(plan.get('apps/dashboard')).toEqual({ mode: 'whole', paths: [] })
  })

  it('promotes to whole-package lint when config is staged alongside sources', () => {
    const plan = buildStagedEslintPlan(
      ['tools/bench/package.json', 'tools/bench/src/cli.ts'],
      packageRoots,
      hasLint,
    )
    expect(plan.get('tools/bench')).toEqual({ mode: 'whole', paths: [] })
  })

  it('covers tools/* workspace packages', () => {
    const plan = buildStagedEslintPlan(
      ['tools/vocab/term-audit/bin/audit.mjs'],
      packageRoots,
      hasLint,
    )
    expect(plan.get('tools/vocab/term-audit')).toEqual({
      mode: 'files',
      paths: ['bin/audit.mjs'],
    })
  })

  it('skips packages without eslint . lint script', () => {
    const plan = buildStagedEslintPlan(['tools/migrations/run.ts'], packageRoots, hasLint)
    expect(plan.size).toBe(0)
  })

  it('ignores non-lintable staged paths outside eslint scope', () => {
    expect(isLintableSourceFile('README.md')).toBe(false)
    const plan = buildStagedEslintPlan(['docs/agent-validation.md'], packageRoots, hasLint)
    expect(plan.size).toBe(0)
  })
})

describe('expandWorkspacePackageRoots', () => {
  it('orders longest roots first for resolution', () => {
    const roots = expandWorkspacePackageRoots(repoRoot, ['apps/*', 'tools/vocab/term-audit'])
    const termAuditIndex = roots.indexOf('tools/vocab/term-audit')
    const dashboardIndex = roots.indexOf('apps/dashboard')
    expect(termAuditIndex).toBeGreaterThanOrEqual(0)
    expect(dashboardIndex).toBeGreaterThanOrEqual(0)
    expect(roots[0].length).toBeGreaterThanOrEqual(roots[roots.length - 1].length)
  })
})
