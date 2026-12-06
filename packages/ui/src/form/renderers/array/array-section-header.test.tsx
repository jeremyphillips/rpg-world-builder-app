import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'

import { formSectionHeaderLabelRowClasses } from '../../presentation/form-section-header.variants'
import { ArraySectionHeader } from './array-section-header.client'

describe('ArraySectionHeader', () => {
  it('renders visible legend with default field-scale header typography', () => {
    const { container } = render(
      <fieldset>
        <ArraySectionHeader
          labelMode="visible"
          showSectionHeader
          sectionLabel="Grants"
          hint="Add mechanical effects."
          hintId="grants-hint"
          legendFieldSize="md"
          legendRhythm="comfortable"
          addActionLayout="stacked"
          arrayIssueCount={0}
          invalidRowCount={0}
          onFocusFirstArrayIssue={() => undefined}
        />
      </fieldset>,
    )

    const legend = container.querySelector('legend')
    const hint = screen.getByText('Add mechanical effects.')
    expect(legend).toBeTruthy()
    expect(screen.getByRole('group', { name: /Grants/ })).toBeInTheDocument()
    expect(screen.getByText('Grants')).toHaveClass('ui-field-label', 'ui-field-label--copy')
    expect(screen.getByText('Grants')).toHaveAttribute('data-field-presentation-size', 'md')
    expect(hint).toHaveClass('ui-field-hint')
    expect(legend).toContainElement(hint)
    expect(document.getElementById('grants-hint')).toContainElement(hint)
  })

  it('keeps an sr-only legend as the only copy of the section name', () => {
    const { container } = render(
      <fieldset>
        <ArraySectionHeader
          labelMode="srOnly"
          showSectionHeader
          sectionLabel="Grants"
          hint="Add mechanical effects."
          hintId="grants-hint"
          legendFieldSize="md"
          legendRhythm="comfortable"
          addActionLayout="stacked"
          arrayIssueCount={0}
          invalidRowCount={0}
          onFocusFirstArrayIssue={() => undefined}
        />
      </fieldset>,
    )

    const legends = container.querySelectorAll('legend')
    expect(legends).toHaveLength(1)
    expect(legends[0]).toHaveClass('sr-only')
    expect(legends[0]).toHaveTextContent('Grants')
    expect(screen.getAllByText('Grants')).toHaveLength(1)
    expect(screen.getByRole('group', { name: /Grants/ })).toBeInTheDocument()
    expect(legends[0]).not.toContainElement(screen.getByText('Add mechanical effects.'))
  })

  it('omits an empty label row for sr-only headers with hint when there are no issues', () => {
    const { container } = render(
      <fieldset>
        <ArraySectionHeader
          labelMode="srOnly"
          showSectionHeader
          sectionLabel="Grants"
          hint="Add mechanical effects."
          hintId="grants-hint"
          legendFieldSize="md"
          legendRhythm="comfortable"
          addActionLayout="stacked"
          arrayIssueCount={0}
          invalidRowCount={0}
          onFocusFirstArrayIssue={() => undefined}
        />
      </fieldset>,
    )

    expect(screen.getByText('Add mechanical effects.')).toBeInTheDocument()
    expect(
      container.querySelector(`.${formSectionHeaderLabelRowClasses.split(' ').join('.')}`),
    ).toBeNull()
  })

  it('gives an anonymous section hint the description id', () => {
    render(
      <ArraySectionHeader
        labelMode="anonymous"
        showSectionHeader
        sectionLabel="Grants"
        hint="Add mechanical effects."
        hintId="grants-hint"
        legendFieldSize="md"
        legendRhythm="comfortable"
        addActionLayout="stacked"
        arrayIssueCount={0}
        invalidRowCount={0}
        onFocusFirstArrayIssue={() => undefined}
      />,
    )

    expect(document.getElementById('grants-hint')).toContainElement(
      screen.getByText('Add mechanical effects.'),
    )
    expect(document.querySelector('legend')).toBeNull()
  })
})
