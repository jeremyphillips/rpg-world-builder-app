import { emptyOverlayChangeCounts } from '@rpg/contracts'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { buildContentColumns } from '../../overview/content-table-config'

vi.mock('@/features/campaign', () => ({
  useCanManageCampaign: vi.fn(() => true),
}))

describe('content surface wiring', () => {
  it('renders catalog layer modified badge in overview column for managers', () => {
    const columns = buildContentColumns([], {
      contentType: 'classes',
      includeImageColumn: false,
      canManage: true,
    })

    const catalogLayerColumn = columns.find(
      (column) => 'accessorKey' in column && column.accessorKey === 'catalogLayer',
    )
    expect(catalogLayerColumn).toBeDefined()

    const cell = catalogLayerColumn!.cell as (ctx: {
      row: { original: { catalogLayer: 'system'; customization: { state: 'modified' } } }
    }) => React.ReactNode

    render(
      <>
        {cell({
          row: {
            original: {
              catalogLayer: 'system',
              customization: {
                state: 'modified',
                counts: { ...emptyOverlayChangeCounts(), totalCount: 1 },
              } as never,
            },
          },
        })}
      </>,
    )

    expect(screen.getByText('Modified')).toBeInTheDocument()
  })
})
