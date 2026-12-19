import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { buildMasterDetailAvailabilityPresentation } from '../../../../lib/master-detail/collection-availability/master-detail-availability.types'
import { MasterDetailAvailabilityHeaderLine } from '../internal/availability-header-line'

describe('MasterDetailAvailabilityHeaderLine', () => {
  it('renders nothing for available rows', () => {
    const { container } = render(
      <MasterDetailAvailabilityHeaderLine
        availability={buildMasterDetailAvailabilityPresentation('sub-1', true)}
      />,
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('renders unavailable status without edit chrome', () => {
    render(
      <MasterDetailAvailabilityHeaderLine
        availability={buildMasterDetailAvailabilityPresentation('sub-1', false)}
      />,
    )

    expect(screen.getByText('Unavailable')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Change' })).not.toBeInTheDocument()
  })
})
