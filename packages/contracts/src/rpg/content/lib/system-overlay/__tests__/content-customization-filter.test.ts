import { describe, expect, it } from 'vitest'

import {
  CONTENT_CUSTOMIZATION_FILTER_ENTRIES,
  CONTENT_CUSTOMIZATION_FILTER_TERM,
  matchesContentCustomizationFilter,
} from '../content-customization-filter'
import { emptyOverlayChangeCounts } from '../changes/summarize'

describe('content customization filter vocabulary', () => {
  it('defines the two-layer customization filter term', () => {
    expect(CONTENT_CUSTOMIZATION_FILTER_TERM.label).toBe('Customization')
    expect(Object.keys(CONTENT_CUSTOMIZATION_FILTER_ENTRIES).sort()).toEqual([
      'all',
      'modified',
      'unmodified',
    ])
  })
})

describe('matchesContentCustomizationFilter', () => {
  const modifiedSystem = {
    catalogLayer: 'system' as const,
    customization: {
      state: 'modified' as const,
      storedPatch: 'present' as const,
      hasDiagnostics: false,
      counts: { ...emptyOverlayChangeCounts(), changedValueCount: 1, totalCount: 1 },
      overlayVersion: 'token',
    },
  }

  const unmodifiedSystem = {
    catalogLayer: 'system' as const,
    customization: {
      state: 'unmodified' as const,
      storedPatch: 'present' as const,
      hasDiagnostics: false,
      counts: emptyOverlayChangeCounts(),
      overlayVersion: 'token',
    },
  }

  const unresolvedSystem = {
    catalogLayer: 'system' as const,
    customization: {
      state: 'unresolved' as const,
      storedPatch: 'present' as const,
      hasDiagnostics: false,
      counts: null,
      overlayVersion: 'token',
    },
  }

  const homebrew = {
    catalogLayer: 'homebrew' as const,
  }

  it('includes every row for all', () => {
    expect(matchesContentCustomizationFilter(modifiedSystem, 'all')).toBe(true)
    expect(matchesContentCustomizationFilter(homebrew, 'all')).toBe(true)
    expect(matchesContentCustomizationFilter(unresolvedSystem, 'all')).toBe(true)
  })

  it('matches modified system rows only', () => {
    expect(matchesContentCustomizationFilter(modifiedSystem, 'modified')).toBe(true)
    expect(matchesContentCustomizationFilter(unmodifiedSystem, 'modified')).toBe(false)
    expect(matchesContentCustomizationFilter(unresolvedSystem, 'modified')).toBe(false)
    expect(matchesContentCustomizationFilter(homebrew, 'modified')).toBe(false)
  })

  it('matches unmodified system rows only', () => {
    expect(matchesContentCustomizationFilter(unmodifiedSystem, 'unmodified')).toBe(true)
    expect(matchesContentCustomizationFilter(modifiedSystem, 'unmodified')).toBe(false)
    expect(matchesContentCustomizationFilter(unresolvedSystem, 'unmodified')).toBe(false)
    expect(matchesContentCustomizationFilter(homebrew, 'unmodified')).toBe(false)
  })
})
