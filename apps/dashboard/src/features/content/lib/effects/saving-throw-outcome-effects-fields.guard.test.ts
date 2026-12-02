import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const FEATURE_ROOT = join(__dirname, '../../../..')

const BINDING_MODULE_SUFFIX = 'content/lib/effects/saving-throw-outcome-effects-fields.ts'

const FORBIDDEN_ROW_SCOPE_PATTERNS = [
  /\$\{\s*binding\.fieldRoot\s*\}/,
  /namePrefix:\s*[`'"].*resolution/,
  /fieldRoot\s*\}\s*\./,
] as const

const REQUIRED_BINDING_PATH_KEYS = [
  'listPath',
  'libraryPath',
  'outcomesPath',
  'successEffectsPath',
] as const

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return entry.name.endsWith('.ts') || entry.name.endsWith('.tsx') ? [path] : []
  })
}

function callsSavingThrowOutcomeEffectsFields(source: string): boolean {
  return /\bsavingThrowOutcomeEffectsFields\s*\(/.test(source)
}

describe('saving throw outcome effects path guard', () => {
  it('passes binding-qualified paths into savingThrowOutcomeEffectsFields', () => {
    const violations: string[] = []
    for (const path of sourceFiles(FEATURE_ROOT)) {
      const relativePath = relative(FEATURE_ROOT, path)
      if (relativePath === BINDING_MODULE_SUFFIX) continue
      const source = readFileSync(path, 'utf8')
      if (!callsSavingThrowOutcomeEffectsFields(source)) continue
      for (const key of REQUIRED_BINDING_PATH_KEYS) {
        if (!new RegExp(`\\b${key}\\s*:`).test(source)) {
          violations.push(`${relativePath}: savingThrowOutcomeEffectsFields missing ${key}`)
        }
      }
    }
    expect(violations).toEqual([])
  })

  it('forbids resolution row-scope footguns in envelope save hosts', () => {
    const violations: string[] = []
    for (const path of sourceFiles(FEATURE_ROOT)) {
      const relativePath = relative(FEATURE_ROOT, path)
      if (!relativePath.includes('save-authoring') && !relativePath.includes('trait-save')) {
        continue
      }
      const source = readFileSync(path, 'utf8')
      for (const pattern of FORBIDDEN_ROW_SCOPE_PATTERNS) {
        if (pattern.test(source)) {
          violations.push(`${relativePath}: forbidden row-scope pattern ${pattern}`)
        }
      }
    }
    expect(violations).toEqual([])
  })
})
