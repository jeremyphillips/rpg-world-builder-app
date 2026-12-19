import { describe, expect, it } from 'vitest'

import {
  AVAILABILITY_STATUS_AVAILABLE,
  AVAILABILITY_STATUS_UNAVAILABLE,
} from '@/lib/campaign-availability/availability-status-summary.lib'

import {
  mapBodyRowAvailableFromForm,
  mapBodyRowAvailableToForm,
  resolveBodyRowAvailabilitySummaryFromForm,
} from '../body-row-availability-form.lib'

describe('body-row-availability-form.lib', () => {
  it('maps omitted availability to Available in summaries', () => {
    expect(resolveBodyRowAvailabilitySummaryFromForm({}).status?.label).toBe(
      AVAILABILITY_STATUS_AVAILABLE.label,
    )
    expect(resolveBodyRowAvailabilitySummaryFromForm({ available: undefined }).status?.label).toBe(
      AVAILABILITY_STATUS_AVAILABLE.label,
    )
  })

  it('maps explicit false to Unavailable in summaries', () => {
    expect(resolveBodyRowAvailabilitySummaryFromForm({ available: false }).status?.label).toBe(
      AVAILABILITY_STATUS_UNAVAILABLE.label,
    )
  })

  it('round-trips form persistence helpers', () => {
    expect(mapBodyRowAvailableToForm(undefined)).toBe(true)
    expect(mapBodyRowAvailableFromForm(true)).toBeUndefined()
    expect(mapBodyRowAvailableFromForm(undefined)).toBeUndefined()
    expect(mapBodyRowAvailableFromForm(false)).toBe(false)
  })
})
