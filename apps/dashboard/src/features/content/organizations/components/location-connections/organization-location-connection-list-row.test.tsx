import type { ComponentProps } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import type { Location } from '@rpg/contracts'

import { buildLocationsById } from '../../../locations/lib/location-display'
import { ALDERMERE, YAWNING_PORTAL, LOCATIONS_LIST } from '../../../locations/fixtures'
import { buildOrganizationLocationConnectionCards } from '../../lib/location-connections/build-organization-location-connection-cards'
import { EntityRowList } from '../../../lib/entity/row-list/entity-row-list'
import { OrganizationLocationConnectionListRow } from './organization-location-connection-list-row'

const CAMPAIGN_ID = 'camp_1'
const locationsById = buildLocationsById(LOCATIONS_LIST)

function previewItemFor(location: Location | null, connectionId = 'conn-1') {
  const { previewItems } = buildOrganizationLocationConnectionCards(
    [
      {
        connection: {
          id: connectionId,
          locationId: location?.id ?? 'missing-location',
          kind: 'headquarters',
        },
        location,
      },
    ],
    { campaignId: CAMPAIGN_ID, locationsById },
  )
  return previewItems[0]!
}

const mutationContext = {
  subjectOrganizationId: 'org-1',
  locationCandidates: { items: LOCATIONS_LIST, isAuthoritativeDomainSet: true },
  connections: [{ id: 'conn-1', locationId: YAWNING_PORTAL.id, kind: 'headquarters' as const }],
  occupancyLoaded: true,
}

function renderListRow(props: ComponentProps<typeof OrganizationLocationConnectionListRow>) {
  return render(
    <MemoryRouter>
      <EntityRowList.Root itemCount={1}>
        <EntityRowList.Group itemCount={1}>
          <OrganizationLocationConnectionListRow {...props} />
        </EntityRowList.Group>
      </EntityRowList.Root>
    </MemoryRouter>,
  )
}

describe('OrganizationLocationConnectionListRow', () => {
  it('renders compact name link, classification suffix, and nearest-parent context', () => {
    renderListRow({
      item: previewItemFor(YAWNING_PORTAL),
      canManage: false,
      mutationContext,
    })

    const link = screen.getByRole('link', { name: 'Yawning Portal' })
    expect(link).toBeInTheDocument()
    expect(link.textContent).toBe('Yawning Portal')
    const headingRow = link.parentElement?.parentElement as HTMLElement
    expect(headingRow).toHaveTextContent('Yawning Portal')
    expect(headingRow).toHaveTextContent('Building · Brewery')
    expect(headingRow.querySelector('[data-inline-metadata-separator]')?.textContent).toContain('·')
    expect(screen.getByText('Building · Brewery')).toBeInTheDocument()
    expect(
      link.parentElement?.parentElement?.querySelector('[aria-hidden="true"]')?.textContent,
    ).toContain('·')
    expect(screen.getByText('Located in Dock Ward')).toBeInTheDocument()
    expect(
      screen.queryByText('Aldermere / Greyshore / Harborford / Dock Ward'),
    ).not.toBeInTheDocument()
  })

  it('omits nearest-parent line for root locations', () => {
    renderListRow({
      item: previewItemFor(ALDERMERE),
      canManage: false,
      mutationContext,
    })

    expect(screen.getByRole('link', { name: 'Aldermere' })).toBeInTheDocument()
    expect(screen.queryByText(/^Located in /)).not.toBeInTheDocument()
  })

  it('renders unavailable badge when target is null', () => {
    renderListRow({
      item: previewItemFor(null),
      canManage: false,
      mutationContext,
    })

    expect(screen.getByText('Unavailable location')).toBeInTheDocument()
    expect(screen.getByText('Unavailable')).toBeInTheDocument()
  })

  it('shows overflow actions for managers', async () => {
    const user = userEvent.setup()
    const onChangeKindConnection = vi.fn()

    renderListRow({
      item: previewItemFor(YAWNING_PORTAL),
      canManage: true,
      mutationContext,
      onChangeKindConnection,
    })

    await user.click(screen.getByRole('button', { name: 'Actions for Yawning Portal' }))
    await user.click(screen.getByRole('menuitem', { name: 'Change relationship type' }))
    expect(onChangeKindConnection).toHaveBeenCalledWith({
      connectionId: 'conn-1',
      locationId: YAWNING_PORTAL.id,
      kind: 'headquarters',
    })
  })
})
