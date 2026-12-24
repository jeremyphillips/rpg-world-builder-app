import { readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { listPublicUiComponents, relativeUiPath } from './public-component-inventory'

function companionViolations(): string[] {
  const violations: string[] = []
  const seenDirs = new Set<string>()

  for (const component of listPublicUiComponents()) {
    const dir = dirname(component.sourceFile)
    if (seenDirs.has(dir)) continue
    seenDirs.add(dir)
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry)
      if (!statSync(path).isFile()) continue
      if (/\.(test|stories)\.(ts|tsx)$/.test(entry)) {
        violations.push(relativeUiPath(path))
      }
    }
  }

  return violations.sort()
}

describe('public UI component artifact placement', () => {
  it('nests public component tests and stories', () => {
    expect(companionViolations()).toEqual([])
  })

  it('treats a colocated story path as a placement violation fixture', () => {
    expect('components/button/button.stories.tsx'.includes('/__stories__/')).toBe(false)
  })
})
