import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations, itAxe } from '../../../../test-utils/index'

import { FieldDerivedMetaProvider } from '../field-derived-meta-context.client'
import { FieldDerivedMeta } from '../field-derived-meta.client'

describe('FieldDerivedMeta', () => {
  it('renders label and value rows with owned semantic classes', () => {
    const { container } = render(
      <FieldDerivedMetaProvider
        meta={{
          rows: [{ label: 'Typical uses', value: 'Assembly · Governance' }],
        }}
      >
        <FieldDerivedMeta id="field-derived-meta" />
      </FieldDerivedMetaProvider>,
    )

    const region = container.firstChild as HTMLElement
    expect(region).toHaveClass('ui-field-derived-meta')
    expect(region.querySelector('.ui-field-derived-meta__row')).not.toBeNull()
    expect(screen.getByText('Typical uses')).toHaveClass('ui-field-derived-meta__label')
    expect(screen.getByText('Assembly · Governance')).toHaveClass('ui-field-derived-meta__value')
  })

  it('reserves one metadata line without placeholder text when empty', () => {
    const { container } = render(
      <FieldDerivedMetaProvider reserveSpace>
        <FieldDerivedMeta />
      </FieldDerivedMetaProvider>,
    )

    const region = container.firstChild as HTMLElement
    expect(region).toHaveClass('ui-field-derived-meta', 'ui-field-derived-meta--reserve')
    expect(region).toHaveAttribute('aria-hidden', 'true')
    expect(region.textContent).toBe('')
    expect(region).not.toHaveAttribute('id')
  })

  it('applies metadata region id only when rows are present', () => {
    render(
      <FieldDerivedMetaProvider meta={{ rows: [{ label: 'Typical uses', value: 'Care' }] }}>
        <FieldDerivedMeta id="field-derived-meta" />
      </FieldDerivedMetaProvider>,
    )

    const region = document.getElementById('field-derived-meta')
    expect(region).toHaveClass('ui-field-derived-meta')
    expect(region).toHaveTextContent('Care')
  })

  it('renders value-only rows on the value element class', () => {
    render(
      <FieldDerivedMetaProvider meta={{ rows: [{ value: 'XP 41,000' }] }}>
        <FieldDerivedMeta />
      </FieldDerivedMetaProvider>,
    )

    expect(screen.getByText('XP 41,000')).toHaveClass('ui-field-derived-meta__value')
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <FieldDerivedMetaProvider
        meta={{ rows: [{ label: 'Typical uses', value: 'Lodging · Retail' }] }}
      >
        <FieldDerivedMeta id="field-derived-meta" />
      </FieldDerivedMetaProvider>,
    )

    await expectNoAxeViolations(container)
  })
})
