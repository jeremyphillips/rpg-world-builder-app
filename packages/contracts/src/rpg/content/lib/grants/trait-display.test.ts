import { describe, expect, it } from 'vitest'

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
