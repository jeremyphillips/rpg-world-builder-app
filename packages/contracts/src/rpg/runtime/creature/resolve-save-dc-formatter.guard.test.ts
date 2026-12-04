import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const RUNTIME_ROOT = join(import.meta.dirname, '..')

const ALLOWLIST = new Set([
  'creature/save-dc/resolve-save-dc.ts',
  'creature/save-dc/resolve-save-dc.test.ts',
  'creature/resolve-save-dc-formatter.guard.test.ts',
  'creature/spell-dc.ts',
  'creature/resolve-ability-preview.ts',
  'creature/ability-save-dc-value.ts',
  'character/derive/index.ts',
  'character/derive/index.test.ts',
  'monster/stat-block.ts',
  'monster/stat-block.test.ts',
])

const BYPASS_FIXTURE =
  "import { abilitySaveDc } from './spell-dc'\nconst dc = abilitySaveDc(score, prof)"

function runtimeFormatSources(): string[] {
  return readdirSync(RUNTIME_ROOT, { withFileTypes: true }).flatMap((entry) => {
    const path = join(RUNTIME_ROOT, entry.name)
    if (entry.isDirectory()) {
      return readdirSync(path, { withFileTypes: true })
        .filter((child) => child.isFile() && child.name.startsWith('format-'))
        .map((child) => join(path, child.name))
    }
    return entry.isFile() && entry.name.startsWith('format-') ? [path] : []
  })
}

function usesAbilitySaveDcForPreview(source: string): boolean {
  return /\babilitySaveDc\s*\(/.test(source)
}

describe('resolveSaveDc formatter guard', () => {
  it('forbids abilitySaveDc in runtime format modules outside the allowlist', () => {
    for (const path of runtimeFormatSources()) {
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
