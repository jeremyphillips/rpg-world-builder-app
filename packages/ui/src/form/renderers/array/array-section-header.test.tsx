import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'

import { formSectionHeaderLabelRowClasses } from '../../presentation/form-section-header.variants'
import { ArraySectionHeader } from './array-section-header.client'

describe('ArraySectionHeader', () => {
  it('renders D1 split legend with visible field-scale header typography', () => {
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

    const legend = container.querySelector('legend.sr-only')
    const hint = screen.getByText('Add mechanical effects.')
    expect(legend).toBeTruthy()
    expect(screen.getByRole('group', { name: /Grants/ })).toBeInTheDocument()
    expect(screen.getByText('Grants', { selector: '[aria-hidden="true"]' })).toHaveClass(
      'ui-field-label',
      'ui-field-label--copy',
    )
    expect(hint).toHaveClass('ui-field-hint')
    expect(legend).not.toContainElement(hint)
    expect(hint).toHaveAttribute('id', 'grants-hint')
    expect(hint.closest('.ui-field-group__heading')).toBeTruthy()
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
    expect(legends[0]?.textContent).toContain('Grants')
    expect(screen.getByRole('group', { name: /Grants/ })).toBeInTheDocument()
    const hint = screen.getByText('Add mechanical effects.')
    expect(legends[0]).not.toContainElement(hint)
    expect(hint).toHaveAttribute('id', 'grants-hint')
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

  it('keeps the array issue link outside the naming legend', () => {
    render(
      <fieldset>
        <ArraySectionHeader
          labelMode="visible"
          showSectionHeader
          sectionLabel="Traits"
          legendFieldSize="md"
          legendRhythm="comfortable"
          addActionLayout="inline"
          arrayIssueCount={1}
          invalidRowCount={1}
          onFocusFirstArrayIssue={() => undefined}
          addControl={<button type="button">Add trait</button>}
        />
      </fieldset>,
    )

    const legend = document.querySelector('legend')
    const issueLink = screen.getByRole('button', { name: 'Review 1 issue in 1 row in Traits' })

    expect(legend).toBeTruthy()
    expect(legend).not.toContainElement(issueLink)
    expect(issueLink.closest('[data-field-legend-label-chrome]')).toBeTruthy()
    expect(issueLink.closest('.ui-field-group__heading')).toBeTruthy()
    expect(screen.getByRole('group', { name: /^Traits$/ })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /^Traits$/ })).not.toHaveAccessibleName(/Review/)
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

    expect(screen.getByText('Add mechanical effects.')).toHaveAttribute('id', 'grants-hint')
    expect(document.querySelector('legend')).toBeNull()
  })
})
