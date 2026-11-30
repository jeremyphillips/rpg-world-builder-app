import { describe, expect, it } from 'vitest'

import '../../mechanical-definition-registrations'
import { contentTraitSchema, grantContentTraitSchema } from './grants'
import { renderTraitFacingBlocksHtml, resolveTraitFacing } from './trait-display'
import { resolveTraitDisplayName } from '../../naming/resolve-trait-display-name'

const speciesHost = { host: 'species' as const }

describe('resolveTraitDisplayName', () => {
  it('returns stored name for custom traits', () => {
    expect(
      resolveTraitDisplayName({
        kind: 'custom',
        id: 'fey-ancestry',
        name: 'Fey Ancestry',
        description: '<p>Advantage on Charm saves.</p>',
      }).name,
    ).toBe('Fey Ancestry')
  })
})

describe('resolveTraitFacing (species host)', () => {
  it('returns ready custom trait text from stored description', () => {
    const facing = resolveTraitFacing(
      {
        kind: 'custom',
        id: 'fey-ancestry',
        name: 'Fey Ancestry',
        description: '<p>Advantage on Charm saves.</p>',
      },
      speciesHost,
    )
    expect(facing.status).toBe('ready')
    if (facing.status !== 'ready') return
    expect(facing.document.identity.name).toBe('Fey Ancestry')
    expect(facing.document.heading).toBe('Fey Ancestry')
  })

  it('derives resistance display from grantGroups', () => {
    const facing = resolveTraitFacing(
      grantContentTraitSchema.parse({
        kind: 'grant',
        id: 'poison-resistance',
        grantGroups: [
          { grants: [{ id: 'resistances-1', kind: 'resistances', damageTypes: ['poison'] }] },
        ],
      }),
      speciesHost,
    )
    expect(facing.status).toBe('ready')
    if (facing.status !== 'ready') return
    expect(facing.document.identity.name).toBe('Damage Resistance')
    expect(renderTraitFacingBlocksHtml(facing.document.blocks)).toBe(
      '<p>You have Resistance to poison damage.</p>',
    )
  })

  it('keeps derived grant labels unless nameOverride is set', () => {
    const base = grantContentTraitSchema.parse({
      kind: 'grant',
      id: 'poison-resistance',
      grantGroups: [
        { grants: [{ id: 'resistances-1', kind: 'resistances', damageTypes: ['poison'] }] },
      ],
    })
    expect(resolveTraitDisplayName(base).name).toBe('Damage Resistance')
    expect(resolveTraitDisplayName(base).source).toBe('definition')

    const overridden = grantContentTraitSchema.parse({
      ...base,
      nameOverride: 'Poison Resilience',
    })
    const identity = resolveTraitDisplayName(overridden)
    expect(identity.name).toBe('Poison Resilience')
    expect(identity.defaultName).toBe('Damage Resistance')
    expect(identity.source).toBe('override')

    const facing = resolveTraitFacing(overridden, speciesHost)
    expect(facing.status).toBe('ready')
    if (facing.status !== 'ready') return
    expect(facing.document.identity.name).toBe('Poison Resilience')
    expect(facing.document.heading).toBe('Poison Resilience')
  })

  it('composes legendary resistance heading notation on rules surfaces', () => {
    const facing = resolveTraitFacing(
      contentTraitSchema.parse({
        kind: 'template',
        id: 'lr',
        templateId: 'legendary-resistance',
        config: { uses: { normal: 3 } },
      }),
      speciesHost,
    )
    expect(facing.status).toBe('ready')
    if (facing.status !== 'ready') return
    expect(facing.document.identity.name).toBe('Legendary Resistance')
    expect(facing.document.heading).toBe('Legendary Resistance (3/Day)')
  })
})
