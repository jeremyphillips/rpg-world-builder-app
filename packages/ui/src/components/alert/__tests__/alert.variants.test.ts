import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { alertVariants } from '../alert.variants'

const alertCss = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '..', 'alert.css'),
  'utf8',
)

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

describe('alert.css', () => {
  it('folds the default border mix onto .ui-alert--default', () => {
    expect(alertCss).toMatch(
      /\.ui-alert--default\s*\{[^}]*--mix-border-default[^}]*border-color:\s*var\(--ui-border-color\)/,
    )
  })
})
