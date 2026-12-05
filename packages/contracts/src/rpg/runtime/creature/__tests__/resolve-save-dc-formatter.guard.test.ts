import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const RUNTIME_ROOT = join(import.meta.dirname, '../..')

const ALLOWLIST = new Set([
  'creature/save-dc/resolve-save-dc.ts',
  'creature/save-dc/__tests__/resolve-save-dc.test.ts',
  'creature/__tests__/resolve-save-dc-formatter.guard.test.ts',
  'creature/ability/spell-dc.ts',
  'creature/ability/resolve-ability-preview.ts',
  'creature/ability/ability-save-dc-value.ts',
  'character/derive/index.ts',
  'character/derive/__tests__/index.test.ts',
  'monster/stat-block/stat-block.ts',
  'monster/stat-block/__tests__/stat-block.test.ts',
])

const BYPASS_FIXTURE =
  "import { abilitySaveDc } from './spell-dc'\nconst dc = abilitySaveDc(score, prof)"

function collectFormatSources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules') return []
      return collectFormatSources(path)
    }
    if (entry.isFile() && entry.name.startsWith('format-') && entry.name.endsWith('.ts')) {
      return [path]
    }
    return []
  })
}

function usesAbilitySaveDcForPreview(source: string): boolean {
  return /\babilitySaveDc\s*\(/.test(source)
}

describe('resolveSaveDc formatter guard', () => {
  it('forbids abilitySaveDc in runtime format modules outside the allowlist', () => {
    for (const path of collectFormatSources(RUNTIME_ROOT)) {
      const relativePath = relative(RUNTIME_ROOT, path)
      const source = readFileSync(path, 'utf8')
      if (!usesAbilitySaveDcForPreview(source)) continue
      expect(
        ALLOWLIST.has(relativePath),
        `${relativePath} must resolve save DCs via resolveSaveDc, not abilitySaveDc`,
      ).toBe(true)
    }
  })

  it('detects representative abilitySaveDc bypass in formatters', () => {
    expect(usesAbilitySaveDcForPreview(BYPASS_FIXTURE)).toBe(true)
  })
})
