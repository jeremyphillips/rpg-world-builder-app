import { describe, expect, it } from 'vitest'

import {
  resolveFieldMessageRegionVisible,
  resolveFieldHeadingRegionVisible,
} from '../field-anatomy-region-visibility.lib'

describe('resolveFieldMessageRegionVisible', () => {
  it('keeps message region for stability reservation without meta rows', () => {
    expect(
      resolveFieldMessageRegionVisible({
        preserveEmptyRegions: false,
        showMessageRegion: true,
        hintPosition: 'below-label',
        hasHint: false,
        hasErrorMessage: false,
        hasDerivedMeta: false,
        reserveDerivedMetaSpace: true,
      }),
    ).toBe(true)
  })

  it('mounts the message region for below-control hints when the control region is absent', () => {
    expect(
      resolveFieldMessageRegionVisible({
        preserveEmptyRegions: false,
        showMessageRegion: true,
        hintPosition: 'below-control',
        hasHint: true,
        hasErrorMessage: false,
        hasDerivedMeta: false,
      }),
    ).toBe(true)
  })

  it('does not mount the message region for invalid chrome without presentable copy', () => {
    expect(
      resolveFieldMessageRegionVisible({
        preserveEmptyRegions: false,
        showMessageRegion: true,
        hintPosition: 'below-label',
        hasHint: false,
        hasErrorMessage: false,
        hasDerivedMeta: false,
      }),
    ).toBe(false)
  })

  it('mounts the message region when inline validation copy is present', () => {
    expect(
      resolveFieldMessageRegionVisible({
        preserveEmptyRegions: false,
        showMessageRegion: true,
        hintPosition: 'below-label',
        hasHint: false,
        hasErrorMessage: true,
        hasDerivedMeta: false,
      }),
    ).toBe(true)
  })
})

describe('resolveFieldHeadingRegionVisible', () => {
  it('does not mount the heading region for below-control hints alone', () => {
    expect(
      resolveFieldHeadingRegionVisible({
        preserveEmptyRegions: false,
        showVisibleLabel: false,
        hasLabel: false,
        hintPosition: 'below-control',
        hasHint: true,
        hasRecommendation: false,
      }),
    ).toBe(false)
  })
})
