import { describe, expect, it } from 'vitest'

import type { FormItem } from '../field-config'
import {
  isFormDocumentDiverged,
  isFormSubtreeDiverged,
  writeFormValuePath,
} from './form-document-divergence.lib'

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

describe('writeFormValuePath', () => {
  const arrayDocument = {
    features: [{ name: 'A', level: 1 }, { name: 'B' }],
  }

  it('keeps feature arrays when absorbing a missing row field path', () => {
    const updated = writeFormValuePath(arrayDocument, 'features.0.note', '') as {
      features: unknown
    }

    expect(Array.isArray(updated.features)).toBe(true)
    expect(updated.features).toHaveLength(2)
    const features = updated.features as Array<Record<string, unknown>>
    expect(features[0]).toEqual({ name: 'A', level: 1, note: '' })
    expect(features[1]).toEqual({ name: 'B' })
  })

  it('keeps nested grant arrays and sibling keys when writing a deep path', () => {
    const nestedDocument = {
      features: [
        {
          name: 'A',
          grants: [
            { name: 'gold', amount: 1 },
            { name: 'silver', amount: 2 },
          ],
        },
      ],
    }

    const updated = writeFormValuePath(nestedDocument, 'features.0.grants.0.name', 'copper') as {
      features: Array<{ grants: unknown[] }>
    }

    expect(Array.isArray(updated.features)).toBe(true)
    expect(Array.isArray(updated.features[0]?.grants)).toBe(true)
    expect(updated.features[0]?.grants).toHaveLength(2)
    expect(updated.features[0]?.grants[0]).toEqual({ name: 'copper', amount: 1 })
    expect(updated.features[0]?.grants[1]).toEqual({ name: 'silver', amount: 2 })
  })
})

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
