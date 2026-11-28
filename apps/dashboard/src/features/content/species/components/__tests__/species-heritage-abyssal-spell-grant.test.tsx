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
      within(screen.getByRole('navigation', { name: 'Heritage options' })).getByRole('button', {
        name: /Abyssal/i,
      }),
    )

    const holdPersonGrantRow = screen.getByRole('group', {
      name: new RegExp(`${holdPerson.name}.*once per long rest`, 'i'),
    })
    expect(holdPersonGrantRow).toHaveTextContent(holdPerson.name)
    expect(holdPersonGrantRow).not.toHaveTextContent(SPELL_REFERENCE_DISPLAY_MESSAGES.unknownSpell)
  })
})
