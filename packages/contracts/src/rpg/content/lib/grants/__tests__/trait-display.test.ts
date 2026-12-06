import { describe, expect, it } from 'vitest'

import { resolutionEffectIdSchema } from '../../resolution/envelope/schema'
import {
  resolvedDisplayNameDefaultName,
  resolvedDisplayNameName,
} from '../../../../primitives/identity/resolved-display-name'
import {
  contentTraitSchema,
  grantContentTraitSchema,
} from '../../../creature/traits/assignment/schema'
import { renderTraitFacingBlocksHtml, resolveTraitFacing } from '../../../../runtime/facing'
import { resolveTraitDisplayName } from '../../../naming/resolve-trait-display-name'

const speciesHost = { host: 'species' as const }

describe('resolveTraitDisplayName', () => {
  it('returns stored name for custom traits', () => {
    expect(
      resolvedDisplayNameName(
        resolveTraitDisplayName({
          kind: 'custom',
          id: 'fey-ancestry',
          name: 'Fey Ancestry',
          description: '<p>Advantage on Charm saves.</p>',
        }),
      ),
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
    expect(resolvedDisplayNameName(facing.document.identity)).toBe('Fey Ancestry')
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
    expect(resolvedDisplayNameName(facing.document.identity)).toBe('Damage Resistance')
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
    expect(resolvedDisplayNameName(resolveTraitDisplayName(base))).toBe('Damage Resistance')
    expect(resolveTraitDisplayName(base).source).toBe('definition')

    const overridden = grantContentTraitSchema.parse({
      ...base,
      nameOverride: 'Poison Resilience',
    })
    const identity = resolveTraitDisplayName(overridden)
    expect(resolvedDisplayNameName(identity)).toBe('Poison Resilience')
    expect(resolvedDisplayNameDefaultName(identity)).toBe('Damage Resistance')
    expect(identity.source).toBe('override')

    const facing = resolveTraitFacing(overridden, speciesHost)
    expect(facing.status).toBe('ready')
    if (facing.status !== 'ready') return
    expect(resolvedDisplayNameName(facing.document.identity)).toBe('Poison Resilience')
    expect(facing.document.heading).toBe('Poison Resilience')
  })

  it('previews save traits with symbolic DC on the species host', () => {
    const effectId = resolutionEffectIdSchema.parse('d1')
    const resolution = {
      selectionMode: 'targets' as const,
      target: { count: 1, kind: 'creature' as const, proximity: { kind: 'reach' as const } },
      method: {
        kind: 'saving-throw' as const,
        ability: 'con' as const,
        dcSource: {
          kind: 'ability' as const,
          reference: { kind: 'ability' as const, ability: 'con' as const },
          proficient: true,
        },
      },
      effects: [
        {
          id: effectId,
          kind: 'damage' as const,
          roll: { dice: { count: 1, faces: 6 } },
          damageType: 'fire' as const,
        },
      ],
      outcomes: [
        {
          result: 'failed-save' as const,
          effects: [{ kind: 'effect-reference' as const, effectId, amount: 'full' as const }],
        },
        {
          result: 'successful-save' as const,
          effects: [{ kind: 'effect-reference' as const, effectId, amount: 'half' as const }],
        },
      ],
    }
    const facing = resolveTraitFacing(
      contentTraitSchema.parse({
        kind: 'save',
        id: 'breath',
        name: 'Breath',
        resolution,
      }),
      speciesHost,
    )
    expect(facing.status).toBe('ready')
    if (facing.status !== 'ready') return
    const prose = renderTraitFacingBlocksHtml(facing.document.blocks)
    expect(prose).toContain('8 + CON mod + PB')
  })

  it('returns incomplete for empty custom trait prose after catalog check', () => {
    const facing = resolveTraitFacing(
      {
        kind: 'custom',
        id: 'marker',
        name: 'Marker',
        description: '',
      },
      speciesHost,
    )
    expect(facing).toEqual({
      status: 'incomplete',
      reason: { code: 'missing-rules-text' },
      document: expect.objectContaining({ heading: 'Marker' }),
    })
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
    expect(resolvedDisplayNameName(facing.document.identity)).toBe('Legendary Resistance')
    expect(facing.document.heading).toBe('Legendary Resistance (3/Day)')
  })
})
