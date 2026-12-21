import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY } from '../../../../lib/master-detail/availability/master-detail-availability-capability.types'
import { buildMasterDetailAvailabilityPresentation } from '../../../../lib/master-detail/collection-availability/master-detail-availability.types'
import { MasterDetailEditorStatusRow } from '../internal/status-row'

describe('MasterDetailEditorStatusRow', () => {
  it('omits positive availability chrome when the row is available', () => {
    render(
      <MasterDetailEditorStatusRow
        availabilityCapability={{
          kind: 'boolean',
          presentation: buildMasterDetailAvailabilityPresentation('sub-1', true),
          checked: true,
          onCheckedChange: () => undefined,
        }}
        issueCount={2}
      />,
    )

    expect(screen.queryByText('Available')).not.toBeInTheDocument()
    expect(screen.getByText('2 issues')).toBeInTheDocument()
  })

  it('renders row-claimed issues beside the count', () => {
    render(
      <MasterDetailEditorStatusRow
        availabilityCapability={MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY}
        issueCount={1}
        headerIssues={[{ path: 'actions.0', message: 'Add an outcome.' }]}
      />,
    )

    expect(screen.getByText('1 issue')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Add an outcome.')
  })

  it('renders unavailable status without a header edit affordance', () => {
    render(
      <MasterDetailEditorStatusRow
        availabilityCapability={{
          kind: 'boolean',
          presentation: buildMasterDetailAvailabilityPresentation('sub-1', false),
          checked: false,
          onCheckedChange: () => undefined,
        }}
      />,
    )

    expect(screen.getByText('Unavailable')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Change' })).not.toBeInTheDocument()
  })
})
