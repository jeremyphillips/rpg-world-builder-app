import { describe, expect, it } from 'vitest'

import {
  resolveAssignOnValueChangeSiblingPath,
  shouldAssignOnValueChange,
} from './field-assign-on-value-change.lib'

describe('fieldAssignOnValueChange', () => {
  it('resolves sibling paths with the enclosing name prefix', () => {
    expect(resolveAssignOnValueChangeSiblingPath('actions.0', 'bonusSource.proficient')).toBe(
      'actions.0.bonusSource.proficient',
    )
    expect(resolveAssignOnValueChangeSiblingPath(undefined, 'dcSource.proficient')).toBe(
      'dcSource.proficient',
    )
  })

  it('assigns only when the control value matches and the sibling is not boolean', () => {
    const config = {
      siblingName: 'bonusSource.proficient',
      whenValue: 'ability',
      assignValue: true,
      skipWhenSiblingIsBoolean: true,
    } as const

    expect(shouldAssignOnValueChange(config, 'ability', undefined)).toBe(true)
    expect(shouldAssignOnValueChange(config, 'ability', false)).toBe(false)
    expect(shouldAssignOnValueChange(config, 'ability', true)).toBe(false)
    expect(shouldAssignOnValueChange(config, 'spellcasting', undefined)).toBe(false)
  })
})
