import { describe, expect, it, vi } from 'vitest'

import {
  assertValidControlRegionParticipation,
  fieldControlParticipationDataAttribute,
  fieldControlRegionParticipates,
  resolveFieldControlRegionParticipation,
} from '../field-region-participation.lib'

describe('field region participation', () => {
  it('defaults to interactive band from controlBand', () => {
    expect(
      resolveFieldControlRegionParticipation({
        controlBand: 'content-sized',
      }),
    ).toEqual({ kind: 'interactive', band: 'content-sized' })
  })

  it('treats only absent participation as non-mounting', () => {
    expect(fieldControlRegionParticipates({ kind: 'absent' })).toBe(false)
    expect(fieldControlRegionParticipates({ kind: 'interactive', band: 'single-line' })).toBe(true)
    expect(fieldControlRegionParticipates({ kind: 'copyOnly', node: 'x' })).toBe(true)
  })

  it('maps participation kinds to data attributes', () => {
    expect(fieldControlParticipationDataAttribute({ kind: 'absent' })).toBe('absent')
    expect(fieldControlParticipationDataAttribute({ kind: 'copyOnly', node: 'x' })).toBe(
      'copy-only',
    )
  })

  it('ties copy-band negative to NEGATIVE_COPY_LABEL_BAND_PROBE', async () => {
    const { NEGATIVE_COPY_LABEL_BAND_PROBE } = await import('../form-composition-label-band.lib')
    const { fieldLabelVerticalGeometryCompliant } =
      await import('../form-composition-label-band.lib')
    expect(fieldLabelVerticalGeometryCompliant(NEGATIVE_COPY_LABEL_BAND_PROBE)).toBe(false)
  })

  it('ties fake-control rejection to the gallery negative fixture module', async () => {
    const { PARTICIPATION_FAKE_CONTROL_NEGATIVE_CHECKS } =
      await import('../../../../stories/form-composition-gallery/form-composition-participation-fake-control-negative')
    expect(PARTICIPATION_FAKE_CONTROL_NEGATIVE_CHECKS[0]?.id).toBe('no-fake-control-band')
  })

  it('rejects invalid interactive participation shapes in dev', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    assertValidControlRegionParticipation({
      kind: 'interactive',
      band: 'single-line',
      node: 'forbidden',
    } as never)
    expect(error).toHaveBeenCalledWith(
      '[Field] interactive participation cannot carry copy-only node content',
    )
    error.mockRestore()
  })
})
