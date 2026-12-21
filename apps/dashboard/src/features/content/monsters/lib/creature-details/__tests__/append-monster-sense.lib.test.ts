import { describe, expect, it, vi } from 'vitest'

import { appendMonsterSense } from '../append-monster-sense.lib'

describe('appendMonsterSense', () => {
  it('prepends a sense row with unset range', () => {
    const setValue = vi.fn()
    appendMonsterSense({ setValue }, [{ type: 'darkvision', range: 60 }], 'blindsight')
    expect(setValue).toHaveBeenCalledWith(
      'senses',
      [{ type: 'blindsight' }, { type: 'darkvision', range: 60 }],
      { shouldDirty: true },
    )
  })
})
