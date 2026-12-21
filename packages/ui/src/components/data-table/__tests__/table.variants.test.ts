import { describe, expect, it } from 'vitest'

import { tableHeaderRowVariants } from '../table.variants'

describe('tableHeaderRowVariants', () => {
  it('uses the shared data-table header row semantic class', () => {
    expect(tableHeaderRowVariants).toBe('ui-data-table__header-row')
  })
})
