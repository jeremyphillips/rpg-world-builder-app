/**
 * D-005 recurrence prevention for the resolution form subgraph (madge@8).
 * Complements resolution-form-graph-boundary.guard.test.ts. Scoped to form modules plus
 * save-authoring (option-map edge from bench-004 D-CYCLE-RESOLUTION investigation).
 */
import { describe, expect, it } from 'vitest'

import {
  collectScopedCircularDependencies,
  cycleTouchesFragments,
  cyclesTouchingFragments,
  normalizeCyclePath,
} from '@/test/form-subgraph-madge.harness'

const RESOLUTION_FORM_SCOPE = [
  'src/features/content/spells/resolution/lib/form',
  'src/features/content/lib/forms/mechanics/save-authoring',
] as const

const RESOLUTION_FORM_SEEDS = [
  'src/features/content/spells/resolution/lib/form/resolution-form-schema.ts',
  'src/features/content/spells/resolution/lib/form/resolution-form-label-maps.ts',
  'src/features/content/spells/resolution/lib/form/resolution-form-option-maps.ts',
] as const

const RESOLUTION_OPTION_MAP_SAVE_SEEDS = [
  'src/features/content/spells/resolution/lib/form/resolution-form-option-maps.ts',
  'src/features/content/lib/forms/mechanics/save-authoring/save-ability-field.ts',
] as const

const OPTION_MAPS_FRAGMENT = 'resolution-form-option-maps'

/** Bench-004 D-CYCLE-RESOLUTION confirmed edges (option maps → save authoring init order). */
const BENCH_RESOLUTION_OPTION_SAVE_CYCLE_FRAGMENTS = [
  ['resolution-form-option-maps.ts', 'save-authoring'],
  ['resolution-form-option-maps.ts', 'save-ability-field.ts'],
] as const

function formatCycle(cycle: string[]): string {
  return cycle.map(normalizeCyclePath).join(' -> ')
}

describe('resolution form graph madge arch', () => {
  it('keeps option-map save-authoring wiring acyclic', async () => {
    const cycles = await collectScopedCircularDependencies({
      seeds: [...RESOLUTION_OPTION_MAP_SAVE_SEEDS],
      scopeDirectoryPrefixes: [...RESOLUTION_FORM_SCOPE],
    })

    expect(
      cycles.map(formatCycle),
      'resolution option maps and save-authoring must not close scoped import cycles',
    ).toEqual([])
  })

  it('keeps resolution option maps outside scoped form import cycles', async () => {
    const cycles = await collectScopedCircularDependencies({
      seeds: [...RESOLUTION_FORM_SEEDS],
      scopeDirectoryPrefixes: [...RESOLUTION_FORM_SCOPE],
    })

    const optionMapCycles = cyclesTouchingFragments(cycles, OPTION_MAPS_FRAGMENT)

    expect(
      optionMapCycles.map(formatCycle),
      'option maps must remain outside import cycles in the resolution form subgraph',
    ).toEqual([])
  })

  it('does not reintroduce bench-004 resolution option-map save-authoring cycles', async () => {
    const cycles = await collectScopedCircularDependencies({
      seeds: [...RESOLUTION_FORM_SEEDS],
      scopeDirectoryPrefixes: [...RESOLUTION_FORM_SCOPE],
    })

    const violations: string[] = []

    for (const cycle of cycles) {
      for (const fragments of BENCH_RESOLUTION_OPTION_SAVE_CYCLE_FRAGMENTS) {
        if (cycleTouchesFragments(cycle, ...fragments)) {
          violations.push(`${fragments.join(' + ')}: ${formatCycle(cycle)}`)
        }
      }
    }

    expect(violations).toEqual([])
  })
})
