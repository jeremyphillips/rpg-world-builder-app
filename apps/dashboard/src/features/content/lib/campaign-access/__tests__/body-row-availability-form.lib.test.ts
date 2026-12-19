import { describe, expect, it } from 'vitest'

import {
  mapBodyRowAvailableFromForm,
  mapBodyRowAvailableToForm,
  resolveBodyRowAvailabilitySummaryFromForm,
} from '../body-row-availability-form.lib'

describe('body-row-availability-form.lib', () => {
  it('maps omitted availability to Available in summaries', () => {
    expect(resolveBodyRowAvailabilitySummaryFromForm({}).status?.label).toBe('Available')
    expect(resolveBodyRowAvailabilitySummaryFromForm({ available: undefined }).status?.label).toBe(
      'Available',
    )
  })

  it('maps explicit false to Unavailable in summaries', () => {
    expect(resolveBodyRowAvailabilitySummaryFromForm({ available: false }).status?.label).toBe(
      'Unavailable',
    )
  })

  it('round-trips form persistence helpers', () => {
    expect(mapBodyRowAvailableToForm(undefined)).toBe(true)
    expect(mapBodyRowAvailableFromForm(true)).toBeUndefined()
    expect(mapBodyRowAvailableFromForm(undefined)).toBeUndefined()
    expect(mapBodyRowAvailableFromForm(false)).toBe(false)
  })
})
