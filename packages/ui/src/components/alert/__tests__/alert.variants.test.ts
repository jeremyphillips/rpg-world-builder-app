import { describe, expect, it } from 'vitest'

import { alertVariants } from '../alert.variants'

describe('alertVariants', () => {
  it('emits default appearance without border-strength companions', () => {
    expect(alertVariants({ variant: 'default' })).toContain('ui-alert--default')
    expect(alertVariants({ variant: 'default' })).not.toContain('ui-border--default')
  })

  it('emits status tones without border companions', () => {
    expect(alertVariants({ variant: 'warning' })).toBe(
      'ui-alert ui-alert--warning ui-alert--comfortable',
    )
    expect(alertVariants({ variant: 'warning' })).not.toMatch(/ui-border--/)
  })
})
