import { describe, expect, it } from 'vitest'

import type { FormItem } from '../field-config'
import {
  encodeFieldPathAsRevealKey,
  expandRevealKeysToLivePaths,
  reconcileValidationSessionRevealKeysAfterArrayIdentityChange,
  resolveArrayCellRevealKeyToLivePath,
} from './validation-session-reveal-keys.lib'
import { collectArraySections } from './resolve-field-order'

const fields: FormItem[] = [
  {
    kind: 'array',
    name: 'traits',
    heading: { label: 'Traits' },
    item: { collapseKey: 'id' },
    fields: [{ type: 'text', name: 'name', label: 'Name' }],
  },
]

describe('validation session reveal keys', () => {
  it('encodes array cell paths with stable row identity', () => {
    const values = {
      traits: [
        { id: 't1', name: '' },
        { id: 't2', name: 'ok' },
      ],
    }
    const sections = collectArraySections(fields, values)
    expect(encodeFieldPathAsRevealKey('traits.0.name', sections, values)).toBe('traits:t1:name')
    expect(encodeFieldPathAsRevealKey('traits.1.name', sections, values)).toBe('traits:t2:name')
    expect(encodeFieldPathAsRevealKey('title', sections, values)).toBe('title')
  })

  it('resolves stable keys to the live index after reorder', () => {
    const before = {
      traits: [
        { id: 't1', name: '' },
        { id: 't2', name: 'ok' },
      ],
    }
    const after = {
      traits: [
        { id: 't2', name: 'ok' },
        { id: 't1', name: '' },
      ],
    }
    const sections = collectArraySections(fields, after)
    const key = encodeFieldPathAsRevealKey('traits.0.name', sections, before)
    expect(key).toBe('traits:t1:name')
    expect(resolveArrayCellRevealKeyToLivePath(key, sections, after)).toBe('traits.1.name')
    const expanded = expandRevealKeysToLivePaths(new Set([key]), fields, after)
    expect(expanded.has('traits.1.name')).toBe(true)
  })

  it('reconciles indexed array reveal keys to stable identity after reorder', () => {
    const before = {
      traits: [
        { id: 't1', name: '' },
        { id: 't2', name: 'ok' },
      ],
    }
    const after = {
      traits: [
        { id: 't2', name: 'ok' },
        { id: 't1', name: '' },
      ],
    }
    const reconciled = reconcileValidationSessionRevealKeysAfterArrayIdentityChange(
      new Set(['traits.0.name', 'traits:t1:name']),
      fields,
      before,
      after,
    )
    expect([...reconciled]).toEqual(['traits:t1:name'])
  })

  it('drops legacy indexed array paths during projection', () => {
    const values = {
      traits: [
        { id: 't2', name: 'ok' },
        { id: 't1', name: '' },
      ],
    }
    const expanded = expandRevealKeysToLivePaths(
      new Set(['traits.0.name', 'traits:t1:name']),
      fields,
      values,
    )
    expect(expanded.has('traits.0.name')).toBe(false)
    expect(expanded.has('traits.1.name')).toBe(true)
  })

  it('drops reveal when a row is removed', () => {
    const values = {
      traits: [{ id: 't2', name: 'ok' }],
    }
    const sections = collectArraySections(fields, values)
    const key = 'traits:t1:name'
    expect(resolveArrayCellRevealKeyToLivePath(key, sections, values)).toBeUndefined()
    expect(expandRevealKeysToLivePaths(new Set([key]), fields, values).size).toBe(0)
  })
})
