import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useWatch } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'

import { CampaignAccessFormProvider } from '../../../lib/campaign-access/campaign-access-form-context'
import { draconicHeritageForm } from '@/test/fixtures/factories/additional/heritage'
import { TestFormShell } from '@/test/form-shell'
import { makeTestQueryClient } from '@/test/render'

import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import type { HeritageForm } from '../../../species/lib/species-heritage-form-fields'
import type * as SpeciesApi from '../../../species/api/species-api'
import { fetchSpeciesHeritageRemovalAvailability } from '../../../species/api/species-api'
import {
  masterDetailEmptyListLabel,
  masterDetailItemNounLabel,
  masterDetailUnnamedItemTitle,
} from '../../../lib/master-detail/master-detail-constants'
import {
  ADD_HERITAGE_OPTION_LABEL,
  HERITAGE_EMPTY_DESCRIPTION,
  HERITAGE_EMPTY_TITLE,
  HERITAGE_GROUP_OVERFLOW_LABEL,
  HERITAGE_OPTIONS_LIST_TITLE,
  HERITAGE_OPTION_MASTER_DETAIL_ITEM_NOUN,
  REMOVE_HERITAGE_GROUP_ACTION,
  SET_UP_HERITAGE_LABEL,
  formatHeritageRemovalConfirmHeadline,
} from '../../lib/species-heritage-form-labels'
import { SpeciesHeritageTab } from '../species-heritage-tab'

const heritageOptionNounLabel = masterDetailItemNounLabel(HERITAGE_OPTION_MASTER_DETAIL_ITEM_NOUN)
const deleteHeritageOptionActionLabel = `Delete ${heritageOptionNounLabel}`
const duplicateHeritageOptionActionLabel = `Duplicate ${heritageOptionNounLabel}`
const deleteHeritageOptionDialogHeadline = `Delete ${heritageOptionNounLabel}?`
const heritageOptionsEmptyListLabel = masterDetailEmptyListLabel(
  HERITAGE_OPTION_MASTER_DETAIL_ITEM_NOUN,
)

vi.mock('@rpg/ui/form', async (importOriginal) => {
  const { stubUiFormItems } = await import('@/test/mocks/ui-form')
  return stubUiFormItems(importOriginal)
})

vi.mock('../../../species/api/species-api', async (importOriginal) => {
  const actual = await importOriginal<typeof SpeciesApi>()
  return {
    ...actual,
    fetchSpeciesHeritageRemovalAvailability: vi.fn(),
  }
})

const mockFetchHeritageRemovalAvailability = vi.mocked(fetchSpeciesHeritageRemovalAvailability)

function HeritageValuesProbe() {
  const heritage = useWatch({ name: 'heritage' }) as HeritageForm | undefined
  return <pre data-testid="heritage-values">{JSON.stringify(heritage)}</pre>
}

function TabShell({
  heritage,
  formCtx: formCtxOverrides,
  entityCatalogLayer,
  campaignId = 'camp-1',
  entityId = 'species-1',
  persistedIdentityRowIdsByPath,
  embeddedSystemOriginRowIds,
}: {
  heritage?: HeritageForm
  formCtx?: ContentFormCtx
  entityCatalogLayer?: ContentFormCtx['entityCatalogLayer']
  campaignId?: string
  entityId?: string
  persistedIdentityRowIdsByPath?: ContentFormCtx['persistedIdentityRowIdsByPath']
  embeddedSystemOriginRowIds?: ContentFormCtx['embeddedSystemOriginRowIds']
}) {
  const formCtx: ContentFormCtx = {
    entityCatalogLayer,
    campaignId,
    entityId,
    persistedIdentityRowIdsByPath,
    embeddedSystemOriginRowIds,
    ...formCtxOverrides,
  }

  return (
    <QueryClientProvider client={makeTestQueryClient()}>
      <CampaignAccessFormProvider>
        <TestFormShell defaultValues={{ heritage }}>
          <SpeciesHeritageTab formCtx={formCtx} />
          <HeritageValuesProbe />
        </TestFormShell>
      </CampaignAccessFormProvider>
    </QueryClientProvider>
  )
}

async function deleteOptionViaOverflow(user: ReturnType<typeof userEvent.setup>, title: string) {
  await user.click(screen.getByRole('button', { name: new RegExp(`Actions for ${title}`, 'i') }))
  await user.click(screen.getByRole('menuitem', { name: deleteHeritageOptionActionLabel }))
}

async function removeHeritageGroupViaOverflow(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: HERITAGE_GROUP_OVERFLOW_LABEL }))
  await user.click(screen.getByRole('menuitem', { name: REMOVE_HERITAGE_GROUP_ACTION }))
}

describe('SpeciesHeritageTab', () => {
  it('shows the empty state when there is no heritage', () => {
    render(<TabShell />)
    expect(screen.getByText(HERITAGE_EMPTY_TITLE)).toBeInTheDocument()
    expect(screen.getByText(HERITAGE_EMPTY_DESCRIPTION)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: SET_UP_HERITAGE_LABEL })).toBeInTheDocument()
    const panel = screen
      .getByRole('button', { name: SET_UP_HERITAGE_LABEL })
      .closest('.ui-inset-panel')
    expect(panel).toHaveClass('ui-inset-panel--dashed')
    expect(panel).not.toHaveClass('ui-card')
  })

  it('adds heritage and shows scalar fields plus options master-detail', async () => {
    const user = userEvent.setup()
    render(<TabShell />)

    await user.click(screen.getByRole('button', { name: SET_UP_HERITAGE_LABEL }))

    await waitFor(() => {
      expect(screen.getByTestId('detail-heritage')).toHaveTextContent('heritage')
    })
    expect(screen.getByTestId('detail-heritage-options-0')).toHaveTextContent('heritage.options.0')
    expect(
      JSON.parse(screen.getByTestId('heritage-values').textContent ?? '{}').options[0],
    ).toMatchObject({ kind: 'custom' })
  })

  it('renders heritage scalar fields and options list when pre-filled', () => {
    render(<TabShell heritage={draconicHeritageForm} />)
    const groupFields = screen.getByTestId('detail-heritage')
    const options = screen.getByRole('navigation', { name: HERITAGE_OPTIONS_LIST_TITLE })
    expect(groupFields).toHaveTextContent('heritage')
    expect(
      groupFields.compareDocumentPosition(options) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: ADD_HERITAGE_OPTION_LABEL })).toBeInTheDocument()
    expect(
      within(screen.getByRole('navigation', { name: HERITAGE_OPTIONS_LIST_TITLE })).getByRole(
        'button',
        {
          name: /Breath Weapon/i,
        },
      ),
    ).toBeInTheDocument()
  })

  it('confirms deletion through the dialog and removes an option row', async () => {
    const user = userEvent.setup()
    render(<TabShell heritage={draconicHeritageForm} entityCatalogLayer="homebrew" />)

    await deleteOptionViaOverflow(user, 'Breath Weapon')
    expect(screen.getByRole('alertdialog')).toHaveTextContent(deleteHeritageOptionDialogHeadline)

    await user.click(screen.getByRole('button', { name: /^Delete$/ }))

    await waitFor(() => {
      expect(screen.getByText(heritageOptionsEmptyListLabel)).toBeInTheDocument()
    })
  })

  it('locks system options on a system species', async () => {
    const user = userEvent.setup()
    render(
      <TabShell
        heritage={draconicHeritageForm}
        entityCatalogLayer="system"
        persistedIdentityRowIdsByPath={{ 'heritage.options': ['o1'] }}
        embeddedSystemOriginRowIds={{ 'heritage.options': ['o1'] }}
      />,
    )

    expect(screen.queryByText(/^System$/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Actions for Breath Weapon/i }))
    expect(
      screen.getByRole('menuitem', { name: duplicateHeritageOptionActionLabel }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: deleteHeritageOptionActionLabel }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: HERITAGE_GROUP_OVERFLOW_LABEL }),
    ).not.toBeInTheDocument()
  })

  it('allows deleting newly added options even on a system species', async () => {
    const user = userEvent.setup()
    render(<TabShell heritage={draconicHeritageForm} entityCatalogLayer="system" />)

    await user.click(screen.getByRole('button', { name: ADD_HERITAGE_OPTION_LABEL }))

    const unnamedOptionTitle = masterDetailUnnamedItemTitle(HERITAGE_OPTION_MASTER_DETAIL_ITEM_NOUN)
    expect(
      screen.getByRole('button', { name: new RegExp(`Actions for ${unnamedOptionTitle}`, 'i') }),
    ).toBeInTheDocument()
  })

  it('allows removing heritage on homebrew species after availability check', async () => {
    const user = userEvent.setup()
    mockFetchHeritageRemovalAvailability.mockResolvedValue({ status: 'allowed' })
    render(<TabShell heritage={draconicHeritageForm} entityCatalogLayer="homebrew" />)

    await removeHeritageGroupViaOverflow(user)
    expect(mockFetchHeritageRemovalAvailability).toHaveBeenCalledWith('camp-1', 'species-1')
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      formatHeritageRemovalConfirmHeadline(draconicHeritageForm.name),
    )

    await user.click(screen.getByRole('button', { name: /^Remove$/ }))

    await waitFor(() => {
      expect(screen.getByText(HERITAGE_EMPTY_TITLE)).toBeInTheDocument()
    })
  })

  it('shows blocked dialog when characters use heritage options', async () => {
    const user = userEvent.setup()
    mockFetchHeritageRemovalAvailability.mockResolvedValue({
      status: 'blocked',
      blockers: [
        {
          kind: 'usage',
          usage: {
            kind: 'character',
            id: 'npc-1',
            label: 'Heritage NPC',
            characterType: 'npc',
            campaignId: 'camp-1',
          },
        },
      ],
    })
    render(<TabShell heritage={draconicHeritageForm} entityCatalogLayer="homebrew" />)

    await removeHeritageGroupViaOverflow(user)

    expect(screen.getByRole('dialog')).toHaveTextContent('Cannot delete Draconic Ancestry')
    expect(screen.getByRole('link', { name: 'Heritage NPC' })).toBeInTheDocument()
    expect(screen.getByTestId('detail-heritage')).toBeInTheDocument()
  })

  it('adds and selects an option in the master-detail editor', async () => {
    const user = userEvent.setup()
    render(<TabShell heritage={draconicHeritageForm} />)

    await user.click(screen.getByRole('button', { name: ADD_HERITAGE_OPTION_LABEL }))

    expect(screen.getByTestId('detail-heritage-options-1')).toHaveTextContent('heritage.options.1')
    expect(
      JSON.parse(screen.getByTestId('heritage-values').textContent ?? '{}').options[1],
    ).toMatchObject({ kind: 'custom' })
  })

  it('lists Unnamed heritage option and keeps an empty name after Add option', async () => {
    const user = userEvent.setup()
    render(<TabShell heritage={draconicHeritageForm} />)

    await user.click(screen.getByRole('button', { name: ADD_HERITAGE_OPTION_LABEL }))

    const unnamedOptionTitle = masterDetailUnnamedItemTitle(HERITAGE_OPTION_MASTER_DETAIL_ITEM_NOUN)
    await waitFor(() => {
      expect(
        screen.getAllByText(unnamedOptionTitle, { selector: '.text-style-label' }).length,
      ).toBeGreaterThan(0)
    })
    const addedOption = JSON.parse(
      screen.getByTestId('heritage-values').textContent ?? '{}',
    ).options?.at(-1)
    expect(addedOption?.name ?? '').toBe('')
  })
})
