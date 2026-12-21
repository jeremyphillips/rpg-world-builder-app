import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { fieldArrayItemVariants } from '../field.variants'

const fieldArrayItemCss = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../field-array-item.css'),
  'utf8',
)

describe('fieldArrayItemVariants', () => {
  it('emits the semantic array item shell without utility chrome', () => {
    const className = fieldArrayItemVariants()
    expect(className).toBe('ui-field-array-item')
    expect(className).not.toContain('rounded-md')
    expect(className).not.toContain('border-border')
  })

  it('styles the shell with equal inset padding on all sides', () => {
    expect(fieldArrayItemCss).toMatch(
      /\.ui-field-array-item\s*\{[^}]*padding:\s*calc\(var\(--spacing\)\s*\*\s*2\)/s,
    )
    expect(fieldArrayItemCss).not.toContain('padding-inline-start')
  })
})
