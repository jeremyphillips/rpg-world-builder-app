/**
 * @vitest-environment jsdom
 */
import { QueryClientProvider } from '@tanstack/react-query'
import { buildContentPurposeSelectors, SPELL_REFERENCE_DISPLAY_MESSAGES } from '@rpg/contracts'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { CampaignAccessFormProvider } from '../../../lib/campaign-access/campaign-access-form-context'
import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import { pickSpecies, pickSpell } from '@/test/fixtures/pick'
import { makeSpell } from '@/test/fixtures/factories/spell'
import { TestFormShell } from '@/test/form-shell'
import { makeTestQueryClient } from '@/test/render'

import { speciesFormDef } from '../../lib/species-form-def'
import type { SpeciesFormValues } from '../../lib/species-form-def'
import { HERITAGE_OPTIONS_LIST_TITLE } from '../../lib/species-heritage-form-labels'
import { SpeciesHeritageTab } from '../species-heritage-tab'

const tieflingHoldPersonId = 'srd-cc-5.2.1:hold-person'
const holdPerson = makeSpell({
  id: tieflingHoldPersonId,
  slug: 'hold-person',
  name: 'Hold Person',
  level: 2,
  status: 'published',
})
const fireBolt = pickSpell('fire-bolt')

const tieflingHeritage = (speciesFormDef.toFormValues(pickSpecies('tiefling')) as SpeciesFormValues)
  .heritage

const formCtx: ContentFormCtx = {
  entityCatalogLayer: 'system',
  campaignId: 'camp-1',
  entityId: 'species-tiefling',
  spellCatalogStatus: 'ready',
  spellCatalogById: new Map([[holdPerson.id, holdPerson]]),
  options: {
    spells: buildContentPurposeSelectors([fireBolt]),
  },
}

describe('SpeciesHeritageTab fiendish legacy spell references', () => {
  it('shows Hold Person in the abyssal grant when the id is only in spellCatalogById', async () => {
    const user = userEvent.setup()
    render(
      <QueryClientProvider client={makeTestQueryClient()}>
        <CampaignAccessFormProvider>
          <TestFormShell defaultValues={{ heritage: tieflingHeritage }}>
            <SpeciesHeritageTab formCtx={formCtx} />
          </TestFormShell>
        </CampaignAccessFormProvider>
      </QueryClientProvider>,
    )

    await user.click(
      within(screen.getByRole('navigation', { name: HERITAGE_OPTIONS_LIST_TITLE })).getByRole(
        'button',
        {
          name: /Abyssal/i,
        },
      ),
    )

    const holdPersonGrantRow = screen.getByRole('group', {
      name: new RegExp(`${holdPerson.name}.*once per long rest`, 'i'),
    })
    expect(holdPersonGrantRow).toHaveTextContent(holdPerson.name)
    expect(holdPersonGrantRow).not.toHaveTextContent(SPELL_REFERENCE_DISPLAY_MESSAGES.unknownSpell)
  })

  it('shows unknown-spell copy for a bogus grant id when the catalog is authoritative', async () => {
    const user = userEvent.setup()
    const heritageWithBogusSpell = structuredClone(tieflingHeritage)
    const abyssal = heritageWithBogusSpell?.options?.find((option) =>
      /abyssal/i.test(option.name ?? ''),
    )
    expect(abyssal).toBeDefined()
    if (!abyssal) throw new Error('expected abyssal heritage option')
    const spellGrant = abyssal.grantGroups
      .flatMap((group) => group.grants)
      .find((grant) => grant.kind === 'spells')
    expect(spellGrant).toBeDefined()
    if (!spellGrant || !spellGrant.spellIds?.length) throw new Error('expected spell grant')
    spellGrant.spellIds[0] = 'srd-cc-5.2.1:bogus-spell'

    const readyCtx: ContentFormCtx = {
      ...formCtx,
      spellCatalogById: new Map([[holdPerson.id, holdPerson]]),
    }

    render(
      <QueryClientProvider client={makeTestQueryClient()}>
        <CampaignAccessFormProvider>
          <TestFormShell defaultValues={{ heritage: heritageWithBogusSpell }}>
            <SpeciesHeritageTab formCtx={readyCtx} />
          </TestFormShell>
        </CampaignAccessFormProvider>
      </QueryClientProvider>,
    )

    await user.click(
      within(screen.getByRole('navigation', { name: HERITAGE_OPTIONS_LIST_TITLE })).getByRole(
        'button',
        {
          name: /Abyssal/i,
        },
      ),
    )

    expect(
      screen
        .getAllByRole('group', {
          name: new RegExp(SPELL_REFERENCE_DISPLAY_MESSAGES.unknownSpell, 'i'),
        })
        .some(
          (row) =>
            row.getAttribute('data-array-item-prefix') ===
            'heritage.options.0.grantGroups.0.grants.1',
        ),
    ).toBe(true)
  })
})
