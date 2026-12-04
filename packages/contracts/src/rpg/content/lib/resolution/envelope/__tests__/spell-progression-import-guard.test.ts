import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const packageRoot = join(fileURLToPath(new URL('.', import.meta.url)), '../../../../../../../')
const resolutionDir = join(packageRoot, 'src/rpg/content/lib/resolution')

const forbiddenImportPatterns = [
  /from\s+['"].*\/spell\/resolution\/progression/,
  /from\s+['"].*\/spell\/resolution\/application-pattern/,
  /from\s+['"].*\/spell\/resolution\/validation-input/,
  /from\s+['"].*\/spell\/resolution\/vocab/,
] as const

function collectSourceFiles(dir: string): string[] {
  const entries = readdirSync(dir)
  const files: string[] = []
  for (const entry of entries) {
    const fullPath = join(dir, entry)
    const stats = statSync(fullPath)
    if (stats.isDirectory()) {
      if (entry === '__tests__') continue
      files.push(...collectSourceFiles(fullPath))
      continue
    }
    if (!entry.endsWith('.ts') || entry.endsWith('.test.ts')) continue
    files.push(fullPath)
  }
  return files
}

describe('lib/resolution spell adapter import guard', () => {
  it('does not import spell progression or application assembly', () => {
    expect(existsSync(resolutionDir)).toBe(true)
    const violations: string[] = []
    for (const file of collectSourceFiles(resolutionDir)) {
      const rel = relative(join(packageRoot, 'src'), file).replaceAll('\\', '/')
      const content = readFileSync(file, 'utf8')
      for (const pattern of forbiddenImportPatterns) {
        if (pattern.test(content)) {
          violations.push(`${rel}: matches ${pattern}`)
        }
      }
    }
    expect(violations).toEqual([])
  })
})
