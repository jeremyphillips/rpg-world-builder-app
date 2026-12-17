import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { fieldAnatomyStackVariants } from '../../components/field/anatomy/field.variants'
import { FormSectionProvider } from '../context/form-section.context'
import { FieldsetLegendHeaderComposition } from './fieldset-legend-header-composition.client'
import { FormSectionHeader } from './form-section-header.client'

describe('FormSectionHeader', () => {
  it('renders hint below the label when an action is present', () => {
    render(
      <FormSectionHeader
        label="Tables"
        hint="Tables provide level-based values referenced by this feature."
        headingScale="subsection"
        action={<button type="button">Add table</button>}
      />,
    )

    expect(screen.getByText('Tables')).toBeInTheDocument()
    expect(
      screen.getByText('Tables provide level-based values referenced by this feature.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add table' })).toBeInTheDocument()
    const row = document.querySelector('.ui-form-heading-row')
    expect(row).toHaveClass('ui-form-heading-row--structural')
    expect(row?.querySelector('.ui-form-heading-row__hint')).toHaveTextContent(
      'Tables provide level-based values referenced by this feature.',
    )
  })

  it('centers the action with a single-line heading when no hint is present', () => {
    render(
      <FormSectionHeader
        label="Equipment"
        headingScale="subsection"
        labelAccessory={<span data-testid="count">2</span>}
        action={<button type="button">Add equipment</button>}
      />,
    )

    expect(document.querySelector('.ui-form-heading-row')).toHaveClass(
      'ui-form-heading-row--single-line',
    )
    expect(screen.getByTestId('count')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add equipment' })).toBeInTheDocument()
  })

  it('applies field-scale typography when headingScale is field', () => {
    render(
      <FormSectionHeader
        label="Columns"
        hint="Add the columns for this table."
        headingScale="field"
        size="md"
        required
      />,
    )

    const label = screen.getByText('Columns')
    expect(label).toHaveClass('ui-field-label', 'ui-field-label--copy')
    expect(label).toHaveAttribute('data-field-presentation-size', 'md')
    expect(screen.getByText('Add the columns for this table.')).toHaveClass('ui-field-hint')
  })

  it('applies structural subsection typography with an explicit headingScale', () => {
    render(
      <FormSectionHeader
        label="Preview"
        hint="Rendered values for this table."
        headingScale="subsection"
        rhythm="comfortable"
      />,
    )

    expect(screen.getByText('Preview')).toHaveClass('ui-field-legend--subsection')
    expect(screen.getByText('Rendered values for this table.')).toHaveClass(
      'ui-field-description',
      'ui-field-description--subsection',
    )
  })

  it('inherits compact density from FormSectionProvider when overrides are omitted', () => {
    render(
      <FormSectionProvider density="compact">
        <FormSectionHeader
          label="Columns"
          hint="Add the columns for this table."
          headingScale="field"
          required
        />
      </FormSectionProvider>,
    )

    expect(screen.getByText('Columns')).toHaveClass('ui-field-label', 'ui-field-label--copy')
    expect(screen.getByText('Columns')).toHaveAttribute('data-field-presentation-size', 'sm')
    expect(screen.getByText('Add the columns for this table.')).toHaveClass('ui-field-hint')
  })

  it('does not duplicate naming when omitLabel delegates the accessible name', () => {
    render(
      <FormSectionHeader
        label="Grants"
        hint="Add the mechanical effects this feature provides."
        headingScale="field"
        omitLabel
        id="grants-array-hint"
      />,
    )

    expect(screen.queryByText('Grants')).not.toBeInTheDocument()
    expect(document.querySelector('.ui-form-heading-row__name .sr-only')).toBeNull()
    expect(
      screen.getByText('Add the mechanical effects this feature provides.'),
    ).toBeInTheDocument()
  })

  it('composes an in-flow legend for field-scale array headers', () => {
    const { container } = render(
      <fieldset className={fieldAnatomyStackVariants({ size: 'md' })}>
        <FieldsetLegendHeaderComposition
          label="Grants"
          hint="Add the mechanical effects this feature provides."
          hintId="grants-array-hint"
          headingScale="field"
          rhythm="comfortable"
          size="md"
          action={<button type="button">Add grant</button>}
          inFlowLegend
        />
      </fieldset>,
    )

    const legend = container.querySelector('legend')
    const hint = screen.getByText('Add the mechanical effects this feature provides.')
    const addButton = screen.getByRole('button', { name: 'Add grant' })

    expect(legend).toHaveClass('sr-only')
    expect(legend).not.toHaveClass('contents')
    expect(legend).not.toHaveClass('ui-field-label')
    expect(legend).not.toContainElement(hint)
    expect(legend).not.toContainElement(addButton)
    const headingRow = container.querySelector('.ui-form-heading-row')
    expect(headingRow?.querySelector('.ui-form-heading-row__name')).toHaveTextContent('Grants')
    expect(hint).toHaveClass('ui-field-hint')
    expect(addButton.closest('.ui-form-heading-row__actions')).toBeTruthy()
  })
})
