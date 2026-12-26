import { readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim()

describe('form heading row import boundary', () => {
  it('does not export heading-row grid classes from form-section-header variants', () => {
    const source = readFileSync(
      `${REPO_ROOT}/packages/ui/src/form/presentation/form-section-header.variants.ts`,
      'utf8',
    )
    expect(source).not.toContain('grid-cols-[minmax(0,1fr)_auto]')
    expect(source).not.toContain('formSectionHeaderActionLayoutGridClasses')
  })

  it('keeps data-field-heading-row scoped to the primitive module', () => {
    let outsideMatches: string
    try {
      outsideMatches = execSync(
        `rg -l 'data-field-heading-row' packages/ui/src --glob '!**/form-heading-row/**' --glob '!**/storybook/**'`,
        { cwd: REPO_ROOT, encoding: 'utf8' },
      ).trim()
    } catch {
      outsideMatches = ''
    }
    expect(outsideMatches).toBe('')
  })
})
