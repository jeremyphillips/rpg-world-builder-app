import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const FEATURE_ROOT = join(__dirname, '../../../..')

const RESOLUTION_TARGET_AUTHORING_MODULE =
  'lib/forms/fields/resolution/resolution-target-authoring-fields'
const AREA_GEOMETRY_MODULE = 'lib/forms/fields/resolution/area-geometry-form-fields'

const GUARDED_SYMBOLS = [
  'areaGeometryFormFields',
  'resolutionTargetAuthoringFields',
  'resolutionOccupantRequirementsFields',
] as const

type GuardedSymbol = (typeof GUARDED_SYMBOLS)[number]

const ALLOWLIST: Record<GuardedSymbol, ReadonlySet<string>> = {
  areaGeometryFormFields: new Set([
    'lib/forms/mechanics/save-authoring/structured-save-targeting-fields.ts',
    'lib/forms/mechanics/save-authoring/structured-save-targeting-fields.test.ts',
    'lib/forms/mechanics/save-authoring/structured-save-targeting-fields.guard.test.ts',
    'lib/forms/fields/resolution/area-geometry-form-fields.test.ts',
    'spells/lib/spell-form-fields.ts',
    'spells/resolution/lib/form/resolution-form-slots.ts',
  ]),
  resolutionTargetAuthoringFields: new Set([
    'lib/forms/mechanics/save-authoring/structured-save-targeting-fields.ts',
    'lib/forms/mechanics/save-authoring/structured-save-targeting-fields.test.ts',
    'lib/forms/mechanics/save-authoring/structured-save-targeting-fields.guard.test.ts',
    'lib/forms/fields/resolution/resolution-target-authoring-inline-labels.test.ts',
    'lib/forms/fields/resolution/resolution-target-authoring-fields.form.test.tsx',
    'spells/resolution/lib/form/resolution-form-slots.ts',
  ]),
  resolutionOccupantRequirementsFields: new Set([
    'lib/forms/mechanics/save-authoring/structured-save-targeting-fields.ts',
    'lib/forms/mechanics/save-authoring/structured-save-targeting-fields.test.ts',
    'lib/forms/mechanics/save-authoring/structured-save-targeting-fields.guard.test.ts',
    'lib/forms/fields/resolution/resolution-target-authoring-fields.test.ts',
    'monsters/lib/actions/detail-fields/section-composers.tsx',
    'spells/resolution/lib/form/resolution-form-slots.ts',
  ]),
}

const DEFINITION_FILES = new Set([
  `${AREA_GEOMETRY_MODULE}.ts`,
  `${RESOLUTION_TARGET_AUTHORING_MODULE}.ts`,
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

describe('structured save targeting composition guard', () => {
  it('allows resolution field builders only on the composer allowlist', () => {
    for (const path of sourceFiles(FEATURE_ROOT)) {
      const relativePath = relative(FEATURE_ROOT, path)
      if (DEFINITION_FILES.has(relativePath)) continue

      const source = readFileSync(path, 'utf8')
      for (const symbol of GUARDED_SYMBOLS) {
        if (!importsSymbol(source, symbol)) continue
        expect(
          ALLOWLIST[symbol].has(relativePath),
          `${relativePath} must compose save targeting through structuredSaveTargetingFields instead of importing ${symbol}`,
        ).toBe(true)
      }
    }
  })
})
