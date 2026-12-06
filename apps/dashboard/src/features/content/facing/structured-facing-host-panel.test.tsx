import {
  reincarnateSpeciesTableFixture,
  createSpellCatalogContext,
  DEFAULT_SYSTEM_RULESET_ID,
  systemDefaultArmorClassRules,
  FacingDocument,
  resolveAuthoredName,
  type FacingBlock,
} from '@rpg/contracts'
import { render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'

import { pickMonster } from '@/test/fixtures/pick'

import { srdSpellcastingProgressionFixture } from '../classes/lib/fixtures/spellcasting-progression-fixture'
import type { facingBlockRenderers } from './facing-block-renderers'
import { facingReasonMessage } from './facing-reason-message'
import { FacingDetailBody } from './facing-detail-body'
import { StructuredFacingHostPanel } from './structured-facing-host-panel'

describe('dashboard facing tables', () => {
  it('requires table support in the dashboard adapter', () => {
    expectTypeOf({}).not.toMatchTypeOf<typeof facingBlockRenderers>()
  })

  it('renders an authored table in Rules Preview', () => {
    render(
      <StructuredFacingHostPanel
        facing={{
          domain: 'classFeature',
          source: 'draft',
          row: {
            kind: 'custom',
            id: 'return-to-life',
            name: 'Return to Life',
            level: 1,
            tables: [reincarnateSpeciesTableFixture],
          },
          host: {
            className: 'Druid',
            rulesetId: 'srd-cc-5.2.1',
            spellcastingProgression: srdSpellcastingProgressionFixture(),
          },
        }}
      />,
    )

    expect(screen.getByText('Preview')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Species' })).toBeInTheDocument()
  })

  it('renders tables from a partial published document with its guidance', () => {
    render(
      <FacingDetailBody
        resolution={{
          status: 'incomplete',
          reason: { code: 'incomplete-spellcasting' },
          document: FacingDocument.create(
            resolveAuthoredName('Incomplete feature'),
            [],
            [{ kind: 'table', table: reincarnateSpeciesTableFixture }],
          ),
        }}
      />,
    )

    expect(screen.getByRole('columnheader', { name: 'Species' })).toBeInTheDocument()
    expect(screen.getByText(/spellcasting/i)).toBeInTheDocument()
  })

  it('rejects an unsupported block in the canonical detail renderer', () => {
    const block = { kind: 'unsupported' }
    expect(() =>
      renderToStaticMarkup(
        <FacingDetailBody
          resolution={{
            status: 'ready',
            document: FacingDocument.create(
              resolveAuthoredName('Unsupported feature'),
              [],
              [block as unknown as FacingBlock],
            ),
          }}
        />,
      ),
    ).toThrow('Unsupported facing block')
  })
})

describe('structured preview guidance', () => {
  it('announces a resolver failure once with sanitized guidance', async () => {
    const normalization = await import('../monsters/lib/form/normalize-monster-form-values')
    const internalMessage = 'private preview normalization failure'
    using normalize = vi
      .spyOn(normalization, 'normalizeMonsterDraftForPreview')
      .mockImplementationOnce(() => {
        throw new Error(internalMessage)
      })
    using logger = vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <StructuredFacingHostPanel
        facing={{
          domain: 'monsterAction',
          source: 'draft',
          values: {} as never,
          ctx: {
            rulesetId: DEFAULT_SYSTEM_RULESET_ID,
            armorClassRules: systemDefaultArmorClassRules(),
            equipmentCatalogStatus: 'ready',
            spellCatalogStatus: 'ready',
          },
          actionId: 'bite',
          section: 'actions',
        }}
      />,
    )

    expect(normalize).toHaveBeenCalledOnce()
    expect(logger).toHaveBeenCalledOnce()
    const [announcement] = screen.getAllByRole('status')
    expect(screen.getAllByRole('status')).toHaveLength(1)
    expect(announcement).toHaveTextContent(facingReasonMessage({ code: 'unexpected' }))
    expect(screen.queryByText(internalMessage)).not.toBeInTheDocument()
  })

  it('renders invalid trait guidance alongside usable authored notes', () => {
    render(
      <StructuredFacingHostPanel
        facing={{
          domain: 'trait',
          source: 'draft',
          hostId: 'monster-traits',
          row: {
            id: 'missing',
            kind: 'template',
            templateId: 'removed-template',
            details: '<p>Keep this detail.</p>',
          },
          monster: {
            name: 'Example',
            lair: undefined,
            forms: undefined,
            movement: [{ mode: 'walk', feet: 30 }],
          },
        }}
      />,
    )
    expect(screen.getByText('Keep this detail.')).toBeInTheDocument()
    expect(
      screen.getByText(facingReasonMessage({ code: 'unresolvable-record' })),
    ).toBeInTheDocument()
  })

  it('renders authored reaction notes and guidance after deleting its source action', () => {
    render(
      <StructuredFacingHostPanel
        facing={{
          domain: 'monsterAction',
          source: 'draft',
          values: {
            ...pickMonster('hell-hound'),
            actions: [],
            reactions: [
              {
                id: 'react',
                kind: 'action-reference',
                name: 'Retaliate',
                actionIds: ['removed-action'],
                description: '<p>Authored reaction notes.</p>',
              },
            ],
          } as never,
          ctx: {
            rulesetId: DEFAULT_SYSTEM_RULESET_ID,
            armorClassRules: systemDefaultArmorClassRules(),
            equipmentCatalogStatus: 'ready',
            spellCatalogStatus: 'ready',
          },
          actionId: 'react',
          section: 'reactions',
        }}
      />,
    )

    expect(screen.getByText('Authored reaction notes.')).toBeInTheDocument()
    expect(
      screen.getByText(facingReasonMessage({ code: 'missing-action-reference' })),
    ).toBeInTheDocument()
  })

  it('renders selected heritage grant rules with catalog guidance', () => {
    render(
      <StructuredFacingHostPanel
        facing={{
          domain: 'trait',
          source: 'draft',
          hostId: 'heritage-options',
          spellCatalog: createSpellCatalogContext({ status: 'ready' }),
          row: {
            id: 'heritage-option',
            kind: 'custom',
            name: 'Heritage Option',
            overrideDisplay: false,
            available: true,
            description: '<p>Authored heritage notes.</p>',
            grantGroups: [
              {
                grants: [
                  {
                    id: 'spell',
                    kind: 'spells',
                    spellIds: ['removed'],
                    ability: 'wis',
                    availability: 'always_prepared',
                  },
                  { id: 'languages', kind: 'languages', languageIds: ['common', 'elvish'] },
                ],
              },
            ],
          },
        }}
      />,
    )

    expect(screen.getByText(/^Spell reference unavailable$/i)).toBeInTheDocument()
    const spellCatalogNoun = 'Spell'
    expect(
      screen.getByText(
        new RegExp(`has ${spellCatalogNoun} reference unavailable always prepared`, 'i'),
      ),
    ).toBeInTheDocument()
    expect(screen.getByText(/Common.*Elvish/i)).toBeInTheDocument()
    expect(screen.getByText('Authored heritage notes.')).toBeInTheDocument()
  })

  it('keeps authored draft prose visible alongside incomplete guidance', () => {
    render(
      <StructuredFacingHostPanel
        facing={{
          domain: 'classFeature',
          source: 'draft',
          row: {
            kind: 'spellcasting',
            id: 'spellcasting',
            name: 'Spellcasting',
            level: 1,
            intro: '<p>Authored spellcasting introduction.</p>',
          },
          host: {
            className: 'Example',
            rulesetId: DEFAULT_SYSTEM_RULESET_ID,
            spellcastingProgression: srdSpellcastingProgressionFixture(),
          },
        }}
      />,
    )

    expect(screen.getByText('Authored spellcasting introduction.')).toBeInTheDocument()
    expect(
      screen.getByText(facingReasonMessage({ code: 'incomplete-spellcasting' })),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
