/**
 * @vitest-environment jsdom
 */
import { render, screen, within } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { DEFAULT_FORM_DENSITY, FormItems, FormSectionContext, type FormItem } from '@rpg/ui/form'
import { describe, expect, it } from 'vitest'

import { damageFieldGroup } from '../../../forms/mechanics/effects/damage-field-group'
import { MasterDetailDetailFormScope } from '../master-detail-detail-form-scope'
import { wrapMasterDetailDetailFields } from '../wrap-master-detail-detail-fields'

const LEGEND_TITLE_TYPOGRAPHY_SELECTOR =
  '.ui-field-legend--section, .ui-field-legend--subsection, .ui-field-legend--section--compact, .ui-field-legend--subsection--compact, .ui-field-label[data-field-presentation-size]'

function fieldGroup(name: string): HTMLElement {
  return screen.getByRole('group', { name })
}

function legendTitleTypographyNode(groupName: string): HTMLElement {
  const fieldset = fieldGroup(groupName)
  const matches = within(fieldset).getAllByText(groupName)
  const visible =
    matches.find((node) => node.closest('.sr-only') === null && node.closest('legend') === null) ??
    matches.find((node) => node.closest('.sr-only') === null) ??
    matches[0]
  expect(visible).toBeTruthy()
  const label = visible as HTMLElement
  const titled =
    label.classList.contains('ui-field-legend') ||
    label.classList.contains('ui-field-legend--section') ||
    label.classList.contains('ui-field-legend--subsection') ||
    label.classList.contains('ui-field-legend--section--compact') ||
    label.classList.contains('ui-field-legend--subsection--compact') ||
    (label.classList.contains('ui-field-label') &&
      label.hasAttribute('data-field-presentation-size'))
      ? label
      : label.closest(LEGEND_TITLE_TYPOGRAPHY_SELECTOR)
  expect(titled).toBeTruthy()
  return titled as HTMLElement
}

function FormItemsHarness({
  items,
  scoped = false,
  parentDepth,
}: {
  items: FormItem[]
  scoped?: boolean
  parentDepth?: number
}) {
  const form = useForm()
  const formItems = <FormItems items={items} idPrefix="detail" namePrefix="row.0" />
  const body = scoped ? (
    <MasterDetailDetailFormScope>{formItems}</MasterDetailDetailFormScope>
  ) : (
    formItems
  )

  if (parentDepth !== undefined) {
    return (
      <FormProvider {...form}>
        <FormSectionContext.Provider
          value={{
            depth: parentDepth,
            namedGroupDepth: parentDepth,
            density: DEFAULT_FORM_DENSITY,
          }}
        >
          <MasterDetailDetailFormScope>{formItems}</MasterDetailDetailFormScope>
        </FormSectionContext.Provider>
      </FormProvider>
    )
  }

  return <FormProvider {...form}>{body}</FormProvider>
}

const damageGroupItem = damageFieldGroup({
  ctx: {},
  damageTypeName: 'damageType',
  rollName: 'roll',
  scope: 'physical',
})

describe('MasterDetailDetailFormScope', () => {
  it('renders section legends for top-level groups outside the detail scope', () => {
    render(<FormItemsHarness items={[damageGroupItem]} />)
    expect(legendTitleTypographyNode('Damage')).toHaveClass(
      'ui-field-legend',
      'ui-field-legend--section',
    )
    expect(legendTitleTypographyNode('Damage')).not.toHaveClass('ui-field-legend--subsection')
  })

  it('renders subsection legends inside the detail scope at depth 0', () => {
    render(<FormItemsHarness items={wrapMasterDetailDetailFields([damageGroupItem])} scoped />)

    expect(legendTitleTypographyNode('Damage')).toHaveClass(
      'ui-field-legend',
      'ui-field-legend--subsection',
    )
    expect(legendTitleTypographyNode('Damage')).not.toHaveClass('ui-field-legend--section')
  })

  it('renders nested named groups as subsection without reverting to section', () => {
    render(
      <FormItemsHarness
        scoped
        items={wrapMasterDetailDetailFields([
          {
            kind: 'group',
            heading: { label: 'Effects' },
            fields: [damageGroupItem],
          },
        ])}
      />,
    )

    expect(legendTitleTypographyNode('Effects')).toHaveClass('ui-field-legend--subsection')
    expect(legendTitleTypographyNode('Damage')).toHaveClass('ui-field-legend--subsection')
  })

  it('preserves namedGroupDepth when the parent is already nested', () => {
    render(
      <FormItemsHarness parentDepth={2} items={wrapMasterDetailDetailFields([damageGroupItem])} />,
    )

    expect(legendTitleTypographyNode('Damage')).toHaveClass('ui-field-legend--subsection')
  })

  it('does not add a fieldset for the scope itself', () => {
    function ScopeOnlyHarness() {
      const form = useForm()
      return (
        <FormProvider {...form}>
          <MasterDetailDetailFormScope>
            <p data-testid="body">Detail body</p>
          </MasterDetailDetailFormScope>
        </FormProvider>
      )
    }

    const { container } = render(<ScopeOnlyHarness />)

    expect(screen.getByTestId('body')).toBeInTheDocument()
    expect(container.querySelectorAll('fieldset')).toHaveLength(0)
  })
})
