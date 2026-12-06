import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

const GRANTS_ROOT = join(__dirname)
const FORM_OPTIONS_ROOT = join(__dirname, '../../form-options')

const FORBIDDEN_FORM_OPTIONS_IMPORTS = [
  /forms\/grants\/grant-row-presentation/,
  /forms\/grants\/grant-form-schema(?:\.ts)?['"]/,
  /forms\/grants\/grant-form-fields/,
]

describe('grant form graph boundary guard', () => {
  it('keeps form-options from importing grant presentation or schema composition modules', () => {
    const source = readFileSync(join(FORM_OPTIONS_ROOT, 'content-field-option.lib.ts'), 'utf8')
    const relativePath = relative(join(__dirname, '../..'), FORM_OPTIONS_ROOT)

    for (const pattern of FORBIDDEN_FORM_OPTIONS_IMPORTS) {
      expect(
        source,
        `${relativePath}/content-field-option.lib.ts must not import ${pattern}`,
      ).not.toMatch(pattern)
    }
    expect(source).toMatch(/grant-spell-reference-presentation\.lib/)
  })

  it('keeps grant-form-schema on leaf schema modules only', () => {
    const source = readFileSync(join(GRANTS_ROOT, 'grant-form-schema.ts'), 'utf8')
    expect(source).not.toMatch(/form-fields/)
    expect(source).toMatch(/equipment-grant-form-schema/)
    expect(source).toMatch(/proficiency-grant-form-schema/)
  })

  it('keeps grant-row-presentation on constants and presentation leaves', () => {
    const source = readFileSync(join(GRANTS_ROOT, 'grant-row-presentation.lib.ts'), 'utf8')
    expect(source).not.toMatch(/from '\.\/grant-form-schema'/)
    expect(source).toMatch(/grant-form-schema\.constants/)
  })
})
