import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { FormHeadingRow } from './form-heading-row.client'

describe('FormHeadingRow', () => {
  it('renders hint on a full-width line below the name row', () => {
    const { container } = render(
      <FormHeadingRow
        headingScale="field"
        nameCluster={<span>Movement</span>}
        actions={<button type="button">Remove</button>}
        hint={<span>Hint copy</span>}
      />,
    )

    expect(screen.getByText('Movement')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    expect(container.querySelector('.ui-form-heading-row__hint')).toHaveTextContent('Hint copy')
    expect(container.querySelector('[data-field-heading-row]')).toBeTruthy()
  })
})
