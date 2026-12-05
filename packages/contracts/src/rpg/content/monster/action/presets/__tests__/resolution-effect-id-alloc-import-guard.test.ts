import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const actionRoot = join(fileURLToPath(new URL('.', import.meta.url)), '..')

const forbiddenImportPatterns = [
  /from\s+['"][^'"]*resolution-effect-id-alloc['"]/,
  /\bnextResolutionEffectId\b/,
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

describe('action preset resolution effect id guard', () => {
  it('keeps static action presets off the dynamic resolution effect id allocator', () => {
    const violations: string[] = []
    for (const file of collectSourceFiles(actionRoot)) {
      const rel = relative(actionRoot, file).replaceAll('\\', '/')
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
