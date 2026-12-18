import { describe, expect, it } from 'vitest'

import { formDirtyQaDisplayName, formDirtyQaRunId } from './form-dirty-qa-fixtures.lib'
import { FORM_DIRTY_QA_SYSTEM_RECORD_IDS } from '../form-validation-proxy.harness.lib'

describe('form dirty QA fixtures helpers', () => {
  it('builds deterministic QA display names', () => {
    expect(formDirtyQaDisplayName('monster', '2026-01-01T00-00-00-000Z')).toBe(
      'QA-FormDirty-monster-2026-01-01T00-00-00-000Z',
    )
  })

  it('sanitizes run ids from ISO timestamps', () => {
    expect(formDirtyQaRunId(new Date('2026-01-01T12:30:00.000Z'))).toBe('2026-01-01T12-30-00-000Z')
  })

  it('exposes fixed system record ids', () => {
    expect(FORM_DIRTY_QA_SYSTEM_RECORD_IDS.spell).toBe('srd-cc-5.2.1:sacred-flame')
  })
})
