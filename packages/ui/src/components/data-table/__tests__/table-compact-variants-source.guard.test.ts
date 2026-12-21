import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../../../../..')

const VARIANT_PATHS = [
  'packages/ui/src/components/field/editable-grid-field/editable-grid.variants.ts',
  'apps/dashboard/src/features/content/components/tables/table-grid.variants.ts',
] as const

const WIDTH_UTILITY = /w-\[70px\]/

describe('table compact variants guard', () => {
  it.each(VARIANT_PATHS)('does not embed raw 70px width utilities in %s', (relativePath) => {
    const source = readFileSync(join(repoRoot, relativePath), 'utf8')
    expect(source).not.toMatch(WIDTH_UTILITY)
  })
})
