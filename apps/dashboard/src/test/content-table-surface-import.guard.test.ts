/**
 * Guards removal of `@/lib/content-table-surface` — campaign consumes FeatureTableRow /
 * DetailOverflowMenu through the content feature barrel; content-internal hosts use
 * relative imports. The lib re-export shim is retired (BENCH-004 rem-content-table-surface).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const dashboardSrc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SHIM_IMPORT = /@\/lib\/content-table-surface\b/
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx'])

function collectSourceFiles(dir: string): string[] {
  const entries = readdirSync(dir)
  const files: string[] = []
  for (const entry of entries) {
    if (entry === 'node_modules' || entry === 'dist') continue
    const absolute = path.join(dir, entry)
    const stats = statSync(absolute)
    if (stats.isDirectory()) {
      files.push(...collectSourceFiles(absolute))
      continue
    }
    if (SOURCE_EXTENSIONS.has(path.extname(entry))) files.push(absolute)
  }
  return files
}

describe('content-table-surface import guard', () => {
  it('does not reintroduce the lib re-export shim', () => {
    expect(readdirSync(path.join(dashboardSrc, 'lib')).includes('content-table-surface.ts')).toBe(
      false,
    )
  })

  it('has no production imports of @/lib/content-table-surface', () => {
    const offenders = collectSourceFiles(dashboardSrc)
      .filter((file) => !file.includes(`${path.sep}test${path.sep}`))
      .filter((file) => !file.endsWith('.guard.test.ts'))
      .filter((file) => SHIM_IMPORT.test(readFileSync(file, 'utf8')))
      .map((file) => path.relative(dashboardSrc, file).split(path.sep).join('/'))

    expect(offenders).toEqual([])
  })
})
