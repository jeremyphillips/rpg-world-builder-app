import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const FORM_ROOT = join(__dirname)
const LABEL_MAPS = join(FORM_ROOT, 'resolution-form-label-maps.ts')

function outcomeFormFieldModules(): string[] {
  return readdirSync(FORM_ROOT)
    .filter((name) => name.startsWith('resolution-outcome') && name.endsWith('-form-fields.ts'))
    .map((name) => join(FORM_ROOT, name))
}

const forbiddenSpellEnvelopeOps =
  /\.(shape|extend|safeExtend|pick|omit|partial)\(\s*(effectResolutionSchema|savingThrowResolutionSchema|spellResolutionSchema)/

function resolutionFormModules(): string[] {
  return readdirSync(FORM_ROOT)
    .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
    .map((name) => join(FORM_ROOT, name))
}

describe('resolution form graph boundary guard', () => {
  it('keeps label maps free of field modules and components', () => {
    const source = readFileSync(LABEL_MAPS, 'utf8')
    expect(source).not.toMatch(/resolution-form-schema|resolution-outcome|components\//)
    expect(source).not.toMatch(/-form-fields/)
  })

  it('forbids outcome form-fields modules from importing resolution components', () => {
    for (const path of outcomeFormFieldModules()) {
      const source = readFileSync(path, 'utf8')
      const relativePath = relative(FORM_ROOT, path)
      expect(
        source,
        `${relativePath} must not import resolution components at module scope`,
      ).not.toMatch(/from ['"].*\/components\//)
    }
  })

  it('keeps spell envelope extension inside contracts spell adapters', () => {
    const violations: string[] = []
    for (const path of [...resolutionFormModules(), ...outcomeFormFieldModules()]) {
      const source = readFileSync(path, 'utf8')
      if (forbiddenSpellEnvelopeOps.test(source)) {
        violations.push(relative(FORM_ROOT, path))
      }
    }
    expect(violations).toEqual([])
  })
})
