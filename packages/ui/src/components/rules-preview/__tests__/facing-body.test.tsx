/**
 * @vitest-environment jsdom
 */
import type { ContentTable } from '@rpg/contracts'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { FacingBody } from '../facing-body'

const sampleTable = { id: 'rage-uses', kind: 'general', name: 'Rage' } as ContentTable

describe('FacingBody', () => {
  it('wraps table blocks for full-width spacing after prose', () => {
    const { container } = render(
      <FacingBody
        blocks={[
          { kind: 'richText', html: '<p>You can enter a rage.</p>' },
          { kind: 'table', table: sampleTable },
        ]}
        renderTable={(table) => <div data-testid="table">{table.name}</div>}
      />,
    )

    expect(screen.getByText('You can enter a rage.')).toBeInTheDocument()
    const tableHost = container.querySelector('.facing-body__table')
    expect(tableHost).toBeTruthy()
    expect(tableHost).toContainElement(screen.getByTestId('table'))
    expect(container.querySelector('.facing-body')).toBeTruthy()
  })
})
