import { emptyOverlayChangeCounts, type WithCampaignAccess } from '@rpg/contracts'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ClassListItem } from '@rpg/contracts'
import type { ColumnDef } from '@rpg/ui'
import { createFilterSchema } from '@rpg/ui/filters'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  classFilterSchema,
  type ClassesOverviewFilterState,
} from '../../classes/lib/classes-overview-columns'
import { buildContentColumns } from './content-table-config'
import { ContentOverviewTable } from './content-overview-table'
import {
  createContentCustomizationFilterField,
  type ContentOverviewBaseFilterState,
} from './content-overview-filter-schema'
import { persistContentOverviewPreferences } from './content-overview-preferences'

vi.mock('@/features/campaign', () => ({
  useCanManageCampaign: vi.fn(() => true),
}))

vi.mock('./hooks/use-content-viewer', () => ({
  useContentViewer: vi.fn(() => ({ kind: 'manage' as const })),
}))

vi.mock('./hooks/use-content-campaign-availability-toggle', () => ({
  useContentCampaignAvailabilityToggle: vi.fn(() => ({
    pending: false,
    blockedOpen: false,
    setBlockedOpen: vi.fn(),
    blockers: [],
    handleAvailableChange: vi.fn(),
  })),
}))

type ClassRow = WithCampaignAccess<ClassListItem>

type TestFilterState = ClassesOverviewFilterState &
  Pick<ContentOverviewBaseFilterState, 'customizationFilter'>

const CAMPAIGN_ID = 'campaign-customization-order'

const customizationOverviewFilterSchema = createFilterSchema<ClassRow, TestFilterState>(
  [...classFilterSchema.fields, createContentCustomizationFilterField<ClassRow, TestFilterState>()],
  { availability: classFilterSchema.availability },
)

const columns = buildContentColumns<ClassListItem>(
  [
    {
      accessorKey: 'hitDie',
      header: 'Hit Die',
      meta: { label: 'Hit Die' },
    },
  ],
  {
    contentType: 'classes',
    nameHref: (row) => `/classes/${row.id}`,
  },
) as ColumnDef<ClassRow, unknown>[]

function buildRows(): ClassRow[] {
  const modified = Array.from({ length: 12 }, (_, index) => {
    const label = String(index + 1).padStart(2, '0')
    return {
      id: `mod-${label}`,
      name: `Alpha mod ${label}`,
      hitDie: 8,
      catalogLayer: 'system' as const,
      status: 'published' as const,
      primaryAbilities: ['str'],
      subclasses: [],
      customization: {
        state: 'modified' as const,
        storedPatch: 'present' as const,
        hasDiagnostics: false,
        counts: { ...emptyOverlayChangeCounts(), changedValueCount: 1, totalCount: 1 },
        overlayVersion: 'token',
      },
      campaignAccess: {
        available: true,
        visibilityMode: 'all_players' as const,
        effectiveAudience: 'all_players' as const,
      },
    }
  })

  const unmodified = Array.from({ length: 8 }, (_, index) => {
    const label = String(index + 1).padStart(2, '0')
    return {
      id: `plain-${label}`,
      name: `Beta plain ${label}`,
      hitDie: 10,
      catalogLayer: 'system' as const,
      status: 'published' as const,
      primaryAbilities: ['dex'],
      subclasses: [],
      customization: {
        state: 'unmodified' as const,
        storedPatch: 'none' as const,
        hasDiagnostics: false,
        counts: emptyOverlayChangeCounts(),
        overlayVersion: null,
      },
      campaignAccess: {
        available: true,
        visibilityMode: 'all_players' as const,
        effectiveAudience: 'all_players' as const,
      },
    }
  })

  return [...modified, ...unmodified] as unknown as ClassRow[]
}

function renderOverview(data: ClassRow[]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <QueryClientProvider client={queryClient}>
            <ContentOverviewTable<ClassRow, TestFilterState>
              contentTypeKey="classes"
              campaignId={CAMPAIGN_ID}
              columns={columns}
              filterSchema={customizationOverviewFilterSchema}
              data={data}
              getEditHref={(row) => `/classes/${row.id}/edit`}
            />
          </QueryClientProvider>
        ),
      },
    ],
    { initialEntries: ['/'] },
  )
  render(<RouterProvider router={router} />)
}

describe('content overview customization filter order', () => {
  beforeEach(() => {
    localStorage.clear()
    persistContentOverviewPreferences('classes', { version: 2, pageSize: 10 })
    Element.prototype.scrollIntoView = vi.fn()
    if (!HTMLElement.prototype.hasPointerCapture) {
      HTMLElement.prototype.hasPointerCapture = () => false
    }
    if (!HTMLElement.prototype.releasePointerCapture) {
      HTMLElement.prototype.releasePointerCapture = () => undefined
    }
  })

  it('applies customization filter before count and pagination', async () => {
    const user = userEvent.setup()
    renderOverview(buildRows())

    await user.click(screen.getByRole('button', { name: /additional filters/i }))
    await user.click(screen.getByRole('combobox', { name: 'Customization' }))
    await user.click(screen.getByRole('option', { name: 'Modified' }))

    expect(screen.getByText('12 results')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Beta plain 01' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Go to next page' }))

    expect(screen.getByRole('link', { name: 'Alpha mod 11' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Alpha mod 04' })).not.toBeInTheDocument()
  })
})
