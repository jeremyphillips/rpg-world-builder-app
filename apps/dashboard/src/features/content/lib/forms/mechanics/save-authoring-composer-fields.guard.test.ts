import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const FEATURE_ROOT = join(__dirname, '../../../..')

const GUARDED_SYMBOLS = ['fixedSaveDcField', 'saveAbilityField'] as const

type GuardedSymbol = (typeof GUARDED_SYMBOLS)[number]

const ALLOWLIST: Record<GuardedSymbol, ReadonlySet<string>> = {
  fixedSaveDcField: new Set([
    'content/lib/forms/mechanics/fixed-save-dc-field.ts',
    'content/lib/forms/mechanics/envelope-save-configuration-fields.tsx',
    'content/lib/forms/mechanics/save-dc-source-fields.ts',
    'content/lib/forms/mechanics/prose-save-configuration-fields.tsx',
    'content/lib/forms/mechanics/save-authoring-field-groups.test.tsx',
    'content/lib/forms/mechanics/save-authoring-composer-fields.guard.test.ts',
    'content/lib/forms/mechanics/fixed-save-dc-field.ts',
  ]),
  saveAbilityField: new Set([
    'content/lib/forms/mechanics/save-ability-field.ts',
    'content/lib/forms/mechanics/envelope-save-configuration-fields.tsx',
    'content/lib/forms/mechanics/save-dc-source-fields.ts',
    'content/lib/forms/mechanics/prose-save-configuration-fields.tsx',
    'content/lib/forms/mechanics/save-authoring-field-groups.test.tsx',
    'content/lib/forms/mechanics/save-authoring-composer-fields.guard.test.ts',
  ]),
}

const BYPASS_FIXTURES: Record<GuardedSymbol, string> = {
  fixedSaveDcField: "import { fixedSaveDcField } from './fixed-save-dc-field'",
  saveAbilityField: "import { saveAbilityField } from './save-ability-field'",
}

const DEFINITION_FILES = new Set([
  'content/lib/forms/mechanics/fixed-save-dc-field.ts',
  'content/lib/forms/mechanics/save-ability-field.ts',
])

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return entry.name.endsWith('.ts') || entry.name.endsWith('.tsx') ? [path] : []
  })
}

function importsSymbol(source: string, symbol: GuardedSymbol): boolean {
  return new RegExp(
    `\\bimport\\s+(?:type\\s+)?(?:\\{[^}]*\\b${symbol}\\b[^}]*\\}|\\b${symbol}\\b)\\s+from`,
  ).test(source)
}

describe('save authoring composer field guard', () => {
  it('allows atomic save fields only through the composer allowlist', () => {
    for (const path of sourceFiles(FEATURE_ROOT)) {
      const relativePath = relative(FEATURE_ROOT, path)
      if (DEFINITION_FILES.has(relativePath)) continue

      const source = readFileSync(path, 'utf8')
      for (const symbol of GUARDED_SYMBOLS) {
        if (!importsSymbol(source, symbol)) continue
        expect(
          ALLOWLIST[symbol].has(relativePath),
          `${relativePath} must use envelopeSaveConfigurationFields instead of importing ${symbol}`,
        ).toBe(true)
      }
    }
  })

  it.each(GUARDED_SYMBOLS)('detects bypass imports for %s', (symbol) => {
    expect(importsSymbol(BYPASS_FIXTURES[symbol], symbol)).toBe(true)
  })
})
