/**
 * Slot entry modules may not import field-shell files transitively (form composition §9).
 */
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

import { collectSlotFieldShellViolations, dashboardRoot } from './form-subgraph-madge.harness'

const featuresRoot = path.join(dashboardRoot, 'src/features')

function collectSlotEntryModules(): string[] {
  const entries: string[] = []

  function walk(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(full)
        continue
      }
      if (entry.name.endsWith('.slot.tsx')) {
        entries.push(path.relative(dashboardRoot, full).split(path.sep).join('/'))
      }
    }
  }

  walk(featuresRoot)
  return entries.sort()
}

describe('form slot field-shell madge boundary', () => {
  it('keeps production slot entry modules off field-shell imports', async () => {
    // One merged madge graph over all slot entries — allow cold TS resolution time.
    const seeds = collectSlotEntryModules()
    expect(seeds.length).toBeGreaterThan(0)

    const violations = await collectSlotFieldShellViolations(seeds)
    expect(
      violations.map((v) => `${v.seed}: ${v.importPath} (${v.bannedFragment})`),
      'slot subgraph modules must not directly import form-field, field-layout, field-anatomy-regions, or composite-group',
    ).toEqual([])
  }, 120_000)

  it('detects a direct FormField import in the negative fixture', async () => {
    const violations = await collectSlotFieldShellViolations([
      'src/test/fixtures/form-slot-field-shell-boundary/direct-form-field.fixture.tsx',
    ])
    expect(violations.length).toBeGreaterThan(0)
    expect(violations.some((v) => v.importPath.includes('FormField'))).toBe(true)
  })

  it('detects an indirect FormField import in the negative fixture', async () => {
    const violations = await collectSlotFieldShellViolations([
      'src/test/fixtures/form-slot-field-shell-boundary/indirect-form-field.fixture.tsx',
    ])
    expect(violations.length).toBeGreaterThan(0)
    expect(
      violations.some(
        (v) =>
          v.importPath.includes('indirect-form-field.helper') || v.importPath.includes('FormField'),
      ),
    ).toBe(true)
  })
})
