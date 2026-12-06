import {
  DEFAULT_SYSTEM_RULESET_ID,
  systemDefaultArmorClassRules,
  type ClassBodyFeature,
} from '@rpg/contracts'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'

import '../classes/lib/class-form-def'
import { adaptClassFeatureDraftRow } from './adapters/class-feature-draft.adapter'
import { resolveCustomClassFeatureFacing } from './domains/class-feature/resolvers/custom-class-feature-facing'
import { facingReasonMessage } from './facing-reason-message'
import type { FacingHostConfig } from './facing-host-config.types'
import { resolveFacing, type ResolveFacingRequest } from './resolve-facing'
import { resolveSpeciesTraitDraftFacing } from './domains/trait/resolve-trait-facing'

describe('rules preview lockdown', () => {
  it('accepts a semantic draft request with no presentation overrides', () => {
    expectTypeOf<FacingHostConfig['source']>().toEqualTypeOf<'draft'>()
    expectTypeOf<
      Extract<keyof FacingHostConfig, 'resolvePanelModel' | 'message' | 'tone' | 'renderTable'>
    >().toEqualTypeOf<never>()
  })

  it('requires a host on persisted trait facing requests', () => {
    type PersistedTraitRequest = Extract<
      ResolveFacingRequest,
      { domain: 'trait'; source: 'persisted' }
    >
    expectTypeOf<PersistedTraitRequest>().toHaveProperty('host')
  })

  it('treats new custom class features without id as ready when description exists', () => {
    const adapted = adaptClassFeatureDraftRow({
      kind: 'custom',
      name: 'Extra Training',
      description: '<p>Practice makes perfect.</p>',
    })
    expect(adapted.status).toBe('ok')
    if (adapted.status !== 'ok') return

    const facing = resolveCustomClassFeatureFacing(adapted.record as never)
    expect(facing.status).toBe('ready')
  })

  it('uses the same authored grant rules for draft and persisted class features', () => {
    const host = { className: 'Example', rulesetId: DEFAULT_SYSTEM_RULESET_ID } as const
    const feature: Extract<ClassBodyFeature, { kind: 'custom' }> = {
      id: 'training',
      kind: 'custom',
      name: 'Training',
      level: 1,
      grantGroups: [
        {
          unlock: { level: 3 },
          grants: [{ id: 'languages', kind: 'languages', languageIds: ['common', 'elvish'] }],
        },
      ],
    }
    const draft = resolveFacing({ domain: 'classFeature', source: 'draft', row: feature, host })
    const persisted = resolveFacing({ domain: 'classFeature', source: 'persisted', feature, host })
    expect(draft).toEqual(persisted)
    expect(draft).toMatchObject({
      status: 'ready',
      document: {
        blocks: [
          {
            kind: 'rules',
            document: [
              [
                {
                  kind: 'text',
                  value: expect.stringMatching(/Level 3:.*Common.*Elvish/i),
                },
              ],
            ],
          },
        ],
      },
    })
  })

  it('marks absent kind incomplete and unknown explicit kind invalid', () => {
    const missingKind = adaptClassFeatureDraftRow({ name: 'Mystery' })
    expect(missingKind).toEqual({
      status: 'incomplete',
      reason: { code: 'missing-kind' },
    })

    const unknown = adaptClassFeatureDraftRow({ kind: 'not-a-kind', name: 'Broken' })
    expect(unknown).toEqual({
      status: 'invalid',
      reason: { code: 'unsupported-kind' },
    })
  })

  it('rejects an unsupported class feature through both facing inputs', () => {
    const forged = { id: 'forged', kind: 'unsupported', name: 'Unsupported feature' }
    const host = { className: 'Example', rulesetId: DEFAULT_SYSTEM_RULESET_ID } as const
    const expected = { status: 'invalid', reason: { code: 'unsupported-kind' } }

    expect(resolveFacing({ domain: 'classFeature', source: 'draft', row: forged, host })).toEqual(
      expected,
    )
    expect(
      resolveFacing({
        domain: 'classFeature',
        source: 'persisted',
        feature: forged as unknown as ClassBodyFeature,
        host,
      }),
    ).toEqual(expected)
  })

  it.each([
    ['pending', { code: 'catalog-pending', catalog: 'spells' }],
    ['error', { code: 'catalog-error', catalog: 'spells' }],
    ['ready', { code: 'missing-spell-reference' }],
  ] as const)(
    'keeps class feature notes during %s spell resolution',
    (spellCatalogStatus, reason) => {
      const feature = {
        id: 'training',
        kind: 'custom',
        name: 'Training',
        level: 1,
        description: '<p>Teach the group.</p>',
        grantGroups: [
          {
            grants: [
              {
                id: 'spells',
                kind: 'spells',
                ability: 'wis',
                spellIds: ['missing'],
                availability: 'always_prepared',
              },
            ],
          },
        ],
      } satisfies ClassBodyFeature
      const host = {
        className: 'Example',
        rulesetId: DEFAULT_SYSTEM_RULESET_ID,
        spellCatalogStatus,
        spellsById: new Map(),
      } as const
      const draft = resolveFacing({ domain: 'classFeature', source: 'draft', row: feature, host })
      const persisted = resolveFacing({
        domain: 'classFeature',
        source: 'persisted',
        feature,
        host,
      })
      expect(draft).toEqual(persisted)
      expect(draft).toMatchObject({
        status: 'unavailable',
        reason,
        document: {
          blocks: expect.arrayContaining([{ kind: 'richText', html: feature.description }]),
        },
      })
    },
  )

  it('preserves authored notes when a species Save is incomplete', () => {
    const row = {
      id: 'save-notes',
      kind: 'save' as const,
      name: 'Searing Wave',
      details: '<p>Only when startled.</p>',
      grantGroups: [],
      overrideDisplay: false,
      available: true,
    }
    const resolution = resolveFacing({
      domain: 'trait',
      source: 'draft',
      hostId: 'species-traits',
      row,
    })
    expect(resolution).toMatchObject({
      status: 'incomplete',
      reason: { code: 'incomplete-trait' },
      document: {
        heading: 'Searing Wave',
        blocks: [{ kind: 'richText', html: '<p>Only when startled.</p>' }],
      },
    })
  })

  it('retains authored rules when a persisted template definition is missing', () => {
    const resolution = resolveFacing({
      domain: 'trait',
      source: 'persisted',
      host: { host: 'species' },
      trait: {
        id: 'removed',
        kind: 'template',
        templateId: 'removed-template',
        details: '<p>Keep the authored detail.</p>',
      },
    })
    expect(resolution).toMatchObject({
      status: 'invalid',
      reason: { code: 'unresolvable-record' },
      document: { blocks: [{ kind: 'richText', html: '<p>Keep the authored detail.</p>' }] },
    })
  })

  it('returns inapplicable for custom species trait drafts', () => {
    expect(
      resolveSpeciesTraitDraftFacing({
        id: 'custom',
        kind: 'custom',
        name: 'Notes',
        description: '<p>Freeform</p>',
        grantGroups: [],
        overrideDisplay: false,
        available: true,
      } as never),
    ).toEqual({ status: 'inapplicable' })
  })

  it('preserves custom trait inapplicability through the facing facade', () => {
    const row = {
      id: 'custom',
      kind: 'custom' as const,
      name: 'Notes',
      description: '<p>Freeform</p>',
      grantGroups: [],
      overrideDisplay: false,
      available: true,
    }
    const inapplicable = { status: 'inapplicable' as const }
    expect(
      resolveFacing({
        domain: 'trait',
        source: 'draft',
        hostId: 'species-traits',
        row,
      }),
    ).toEqual(inapplicable)
    expect(
      resolveFacing({
        domain: 'trait',
        source: 'draft',
        hostId: 'monster-traits',
        row,
        monster: {
          name: 'Example',
          lair: undefined,
          forms: undefined,
          movement: [{ mode: 'walk', feet: 30 }],
        },
      }),
    ).toEqual(inapplicable)
    expect(
      resolveFacing({
        domain: 'trait',
        source: 'draft',
        hostId: 'monster-traits',
        row: { ...row, kind: 'unsupported' },
        monster: {
          name: 'Example',
          lair: undefined,
          forms: undefined,
          movement: [{ mode: 'walk', feet: 30 }],
        },
      }),
    ).toEqual({ status: 'invalid', reason: { code: 'unsupported-kind' } })
  })

  it('maps a thrown normalization failure to sanitized guidance', async () => {
    const monsterNormalization = await import('../monsters/lib/form/normalize-monster-form-values')
    const internalMessage = 'private normalization failure'
    using normalize = vi
      .spyOn(monsterNormalization, 'normalizeMonsterDraftForPreview')
      .mockImplementationOnce(() => {
        throw new Error(internalMessage)
      })
    using logger = vi.spyOn(console, 'error').mockImplementation(() => {})
    const facing = resolveFacing({
      domain: 'monsterAction',
      source: 'draft',
      values: {} as never,
      ctx: {
        rulesetId: 'srd-cc-5.2.1',
        armorClassRules: systemDefaultArmorClassRules(),
        equipmentCatalogStatus: 'ready',
        spellCatalogStatus: 'ready',
      },
      actionId: 'bite',
      section: 'actions',
    })

    expect(normalize).toHaveBeenCalledOnce()
    expect(logger).toHaveBeenCalledOnce()
    expect(facing).toEqual({ status: 'failed', reason: { code: 'unexpected' } })
    expect(facingReasonMessage({ code: 'unexpected' })).not.toContain(internalMessage)
  })
})
