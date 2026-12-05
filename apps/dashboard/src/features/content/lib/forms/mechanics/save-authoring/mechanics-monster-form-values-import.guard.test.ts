import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const MECHANICS_ROOT = join(__dirname, '..')

const MONSTER_FORM_VALUES_IMPORT = /from\s+['"][^'"]*monsters\/lib\/monster-form-values['"]/

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return entry.name.endsWith('.ts') || entry.name.endsWith('.tsx') ? [path] : []
  })
}

describe('mechanics monster form values import guard', () => {
  it('does not import MonsterFormValues from the monsters feature', () => {
    const violations: string[] = []

    for (const path of sourceFiles(MECHANICS_ROOT)) {
      const relativePath = relative(join(MECHANICS_ROOT, '../../..'), path)
      if (relativePath.endsWith('.guard.test.ts')) continue

      const source = readFileSync(path, 'utf8')
      if (MONSTER_FORM_VALUES_IMPORT.test(source)) {
        violations.push(`${relativePath}: imports monster-form-values`)
      }
    }

    expect(violations).toEqual([])
  })
})
