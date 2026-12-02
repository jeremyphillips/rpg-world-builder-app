import { describe, expect, it } from 'vitest'

import { MONSTER_ACTION_UNRESOLVED_REFERENCE } from '../../runtime/monster/resolve-monster-action-identity'
import { resolvedDisplayName } from '../../primitives/identity/resolved-display-name'
import { projectContentRowDisplayTitle } from './project-content-row-display-title'

describe('projectContentRowDisplayTitle', () => {
  it('uses Unnamed <noun> for incomplete identity', () => {
    const identity = resolvedDisplayName({ source: 'incomplete' })
    expect(projectContentRowDisplayTitle({ identity, itemNoun: 'Action' })).toBe('Unnamed Action')
  })

  it('projects unresolved reference from monster runtime constant', () => {
    const identity = resolvedDisplayName({ source: 'unresolved-reference' })
    expect(projectContentRowDisplayTitle({ identity, itemNoun: 'Action' })).toBe(
      MONSTER_ACTION_UNRESOLVED_REFERENCE,
    )
  })

  it('preserves pending-reference empty name without inventing Unnamed', () => {
    const identity = resolvedDisplayName({ source: 'pending-reference' })
    expect(projectContentRowDisplayTitle({ identity, itemNoun: 'Action' })).toBe('')
  })

  it('uses override name when present', () => {
    const identity = resolvedDisplayName({
      name: 'My Bite',
      defaultName: 'Bite',
      source: 'override',
    })
    expect(projectContentRowDisplayTitle({ identity, itemNoun: 'Action' })).toBe('My Bite')
  })

  // Registry unresolved-family mounted proof is expensive; contracts boundary covers the label arm.
  it('uses unresolved-family registry label', () => {
    const identity = resolvedDisplayName({
      source: 'unresolved-family',
      name: 'Natural weapon',
    })
    expect(projectContentRowDisplayTitle({ identity, itemNoun: 'Action' })).toBe('Natural weapon')
  })

  it('uses derived definition name', () => {
    const identity = resolvedDisplayName({
      name: 'Natural weapon',
      source: 'definition',
    })
    expect(projectContentRowDisplayTitle({ identity, itemNoun: 'Action' })).toBe('Natural weapon')
  })
})
