import { describe, expect, it } from 'vitest'

import type { FormItem } from '../field-config'
import { isFormDocumentDiverged, isFormSubtreeDiverged } from './form-document-divergence.lib'

const visibilityFields: FormItem[] = [
  {
    type: 'select',
    name: 'kind',
    label: 'Kind',
    options: [],
  },
  {
    type: 'text',
    name: 'hiddenField',
    label: 'Hidden',
    visibility: {
      dependsOn: ['kind'],
      visibleWhen: (values) => values.kind === 'show',
    },
  },
]

describe('isFormDocumentDiverged', () => {
  it('returns false for equal documents', () => {
    expect(isFormDocumentDiverged({ name: 'A' }, { name: 'A' })).toBe(false)
  })

  it('omits hidden paths per participating values rules', () => {
    const baseline = { kind: 'hide', hiddenField: 'stale' }
    const current = { kind: 'hide', hiddenField: 'different' }
    expect(isFormDocumentDiverged(baseline, current)).toBe(true)
    expect(isFormDocumentDiverged(baseline, current, visibilityFields)).toBe(false)
  })
})

describe('isFormSubtreeDiverged', () => {
  it('compares a nested path', () => {
    const baseline = { media: { revision: 1 } }
    const current = { media: { revision: 2 } }
    expect(isFormSubtreeDiverged(baseline, current, 'media')).toBe(true)
    expect(isFormSubtreeDiverged(baseline, { media: { revision: 1 } }, 'media')).toBe(false)
  })
})
