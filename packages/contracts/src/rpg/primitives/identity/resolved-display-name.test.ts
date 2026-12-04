import { describe, expect, it } from 'vitest'

import {
  DISPLAY_NAME_SOURCES,
  type DisplayNameSource,
  publishAllowsIdentity,
  ResolvedDisplayNameInputError,
  resolvedDisplayName,
  resolvedDisplayNameDefaultName,
  resolvedDisplayNameName,
  type ResolvedDisplayNameInput,
  UNRESOLVED_REFERENCE_LABEL,
} from './resolved-display-name'

const PUBLISH_ALLOWED_SOURCES = new Set<DisplayNameSource>([
  'authored',
  'override',
  'definition',
  'reference',
  'family',
  'recognized-preset',
])

function minimalIdentity(source: DisplayNameSource) {
  switch (source) {
    case 'incomplete':
      return resolvedDisplayName({ source: 'incomplete' })
    case 'pending-reference':
    case 'unresolved-reference':
      return resolvedDisplayName({ source })
    case 'override':
      return resolvedDisplayName({ source, name: 'A', defaultName: 'B' })
    default:
      return resolvedDisplayName({ source, name: 'X' } as ResolvedDisplayNameInput)
  }
}

describe('resolvedDisplayName', () => {
  it('rejects a name on incomplete', () => {
    expect(() =>
      resolvedDisplayName({
        source: 'incomplete',
        name: 'Trait 2',
      } as never),
    ).toThrow(ResolvedDisplayNameInputError)
  })

  it('builds incomplete without name fields', () => {
    const identity = resolvedDisplayName({ source: 'incomplete' })
    expect(identity.source).toBe('incomplete')
    expect(resolvedDisplayNameName(identity)).toBe('')
    expect(resolvedDisplayNameDefaultName(identity)).toBe('')
  })

  it('covers pending and unresolved reference arms', () => {
    const pending = resolvedDisplayName({ source: 'pending-reference' })
    const unresolvedRef = resolvedDisplayName({ source: 'unresolved-reference' })
    expect(pending.source).toBe('pending-reference')
    expect(unresolvedRef.source).toBe('unresolved-reference')
    expect(resolvedDisplayNameName(unresolvedRef)).toBe('')
  })

  it('covers registry unresolved arms with labels', () => {
    const family = resolvedDisplayName({
      source: 'unresolved-family',
      name: 'Damage Resistance',
    })
    expect(family.source).toBe('unresolved-family')
    expect(resolvedDisplayNameName(family)).toBe('Damage Resistance')

    const preset = resolvedDisplayName({ source: 'unresolved-preset', name: 'Bite' })
    expect(preset.source).toBe('unresolved-preset')
    expect(resolvedDisplayNameName(preset)).toBe('Bite')

    const definition = resolvedDisplayName({ source: 'unresolved-definition', name: '' })
    expect(definition.source).toBe('unresolved-definition')
  })

  it('covers resolved arms', () => {
    const authored = resolvedDisplayName({ name: 'Custom', source: 'authored' })
    expect(authored.source).toBe('authored')
    expect(resolvedDisplayNameName(authored)).toBe('Custom')

    const override = resolvedDisplayName({
      name: 'My Bite',
      defaultName: 'Bite',
      source: 'override',
    })
    expect(override.source).toBe('override')
    expect(resolvedDisplayNameDefaultName(override)).toBe('Bite')

    const reference = resolvedDisplayName({ name: 'Dagger', source: 'reference' })
    expect(reference.source).toBe('reference')

    expect(
      resolvedDisplayName({ name: UNRESOLVED_REFERENCE_LABEL, source: 'definition' }).source,
    ).toBe('definition')
  })

  it('publishAllowsIdentity matches resolved sources only', () => {
    expect(publishAllowsIdentity(resolvedDisplayName({ name: 'Bite', source: 'definition' }))).toBe(
      true,
    )
    expect(
      publishAllowsIdentity(resolvedDisplayName({ source: 'unresolved-family', name: 'X' })),
    ).toBe(false)
    expect(publishAllowsIdentity(resolvedDisplayName({ source: 'incomplete' }))).toBe(false)
  })

  it('publishAllowsIdentity covers every DISPLAY_NAME_SOURCES member', () => {
    for (const source of DISPLAY_NAME_SOURCES) {
      expect(publishAllowsIdentity(minimalIdentity(source))).toBe(
        PUBLISH_ALLOWED_SOURCES.has(source),
      )
    }
  })

  it('rejects override without defaultName', () => {
    expect(() => resolvedDisplayName({ name: 'X', defaultName: '', source: 'override' })).toThrow(
      ResolvedDisplayNameInputError,
    )
  })
})
