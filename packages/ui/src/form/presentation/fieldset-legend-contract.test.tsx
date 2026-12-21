import type { ComponentProps } from 'react'
import userEvent from '@testing-library/user-event'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { FieldGroup } from '../../components/field/groups/field-group'
import { FieldLegendInfoSibling } from '../../components/field/anatomy/field-label-content'
import { TextField } from '../../components/field/text-field/text-field'
import { FieldsetLegendHeaderComposition } from './fieldset-legend-header-composition.client'
import { CompositeGroup } from './composite-group.client'
import { ArraySectionHeader } from '../renderers/array/array-section-header.client'

/**
 * Real-browser: deferred — jsdom exercises accessible name/description via
 * testing-library; native fieldset/legend layout is covered manually via
 * Storybook `Forms/Layout/FieldGroup` (`WithDescription`, `FieldScaleCollapsible`).
 */

const sampleField = <TextField id="matrix-demo" label="Entry" />

const legendActionSlotSelector = '.ui-form-heading-row__actions'

function legendElement(fieldset: HTMLElement): HTMLLegendElement {
  const legend = fieldset.querySelector('legend')
  expect(legend).toBeTruthy()
  return legend as HTMLLegendElement
}

function expectDescribedByHint(fieldset: HTMLElement, hint: HTMLElement): void {
  const describedBy = fieldset.getAttribute('aria-describedby')
  expect(describedBy).toBeTruthy()
  expect(describedBy?.split(/\s+/)).toContain(hint.id)
  expect(document.getElementById(hint.id)).toBe(hint)
}

function baseArrayHeaderProps() {
  return {
    showSectionHeader: true,
    sectionLabel: 'Grants',
    legendFieldSize: 'md' as const,
    legendRhythm: 'comfortable' as const,
    addActionLayout: 'stacked' as const,
    arrayIssueCount: 0,
    invalidRowCount: 0,
    onFocusFirstArrayIssue: () => undefined,
  }
}

function renderArrayInFieldset(
  props: ComponentProps<typeof ArraySectionHeader>,
  describedBy?: string,
) {
  return render(
    <fieldset aria-describedby={describedBy}>
      <ArraySectionHeader {...props} />
      <div data-testid="array-body">rows</div>
    </fieldset>,
  )
}

describe('fieldset legend contract verification matrix', () => {
  it('exposes focusable info chrome when the naming legend is sr-only and hint is omitted', async () => {
    const user = userEvent.setup()
    render(
      <fieldset>
        <FieldsetLegendHeaderComposition
          label="Traits"
          headingScale="field"
          rhythm="comfortable"
          size="md"
          inFlowLegend
          showVisibleLabel={false}
          legendSrOnly
          legendLabelChrome={<FieldLegendInfoSibling label="Traits" info="Shown on your sheet." />}
        />
        <div data-testid="body">rows</div>
      </fieldset>,
    )

    const fieldset = screen.getByRole('group', { name: 'Traits' })
    const legend = legendElement(fieldset)
    expect(legend).toHaveClass('sr-only')
    expect(legend).toHaveTextContent('Traits')
    expect(screen.queryByText('Shown on your sheet.')).not.toBeInTheDocument()
    expect(fieldset).not.toHaveAttribute('aria-describedby')

    const infoButton = screen.getByRole('button', { name: 'About Traits' })
    expect(legend).not.toContainElement(infoButton)
    expect(screen.getAllByText('Traits')).toHaveLength(1)

    infoButton.focus()
    expect(infoButton).toHaveFocus()
    await user.keyboard('{Enter}')
  })

  describe('static FieldGroup', () => {
    it.each([
      {
        case: 'name only',
        hint: undefined,
        actionLabel: undefined,
        expectedName: 'Basics',
        expectedDescription: undefined,
        excludeName: [] as string[],
      },
      {
        case: 'hint description',
        hint: 'Shown on your sheet.',
        actionLabel: undefined,
        expectedName: 'Basics',
        expectedDescription: 'Shown on your sheet.',
        excludeName: ['Shown on your sheet.'],
      },
      {
        case: 'legend action',
        hint: undefined,
        actionLabel: 'Set up manually',
        expectedName: 'Basics',
        expectedDescription: undefined,
        excludeName: ['Set up manually'],
      },
      {
        case: 'hint and legend action',
        hint: 'Optional tuning.',
        actionLabel: 'Reset',
        expectedName: 'Basics',
        expectedDescription: 'Optional tuning.',
        excludeName: ['Optional tuning.', 'Reset'],
      },
    ])('$case', async ({ hint, actionLabel, expectedName, expectedDescription, excludeName }) => {
      render(
        <FieldGroup
          legend="Basics"
          hint={hint}
          legendAction={actionLabel ? <button type="button">{actionLabel}</button> : undefined}
        >
          {sampleField}
        </FieldGroup>,
      )

      const fieldset = screen.getByRole('group', { name: expectedName })
      const legend = legendElement(fieldset)

      if (expectedDescription) {
        const hintNode = screen.getByText(expectedDescription)
        expect(legend).not.toContainElement(hintNode)
        expectDescribedByHint(fieldset, hintNode)
        expect(fieldset).toHaveAccessibleDescription(expectedDescription)
      } else {
        expect(fieldset).not.toHaveAttribute('aria-describedby')
      }

      for (const fragment of excludeName) {
        expect(fieldset).not.toHaveAccessibleName(new RegExp(fragment, 'i'))
      }

      if (actionLabel) {
        const action = screen.getByRole('button', { name: actionLabel })
        expect(legend).not.toContainElement(action)
        expect(action.closest(legendActionSlotSelector)).toBeTruthy()
        expect(fieldset).toContainElement(action)
        action.focus()
        expect(action).toHaveFocus()
      }
    })
  })

  describe('collapsible FieldGroup', () => {
    it('exposes disclosure name, expansion state, hint description, and outside actions', async () => {
      const user = userEvent.setup()
      render(
        <FieldGroup
          legend="Optional details"
          hint="Member affinities and description"
          legendAction={<button type="button">Clear</button>}
          disclosure={{ variant: 'legend', defaultOpen: false }}
        >
          {sampleField}
        </FieldGroup>,
      )

      const fieldset = screen.getByRole('group', { name: /Optional details/ })
      const hint = screen.getByText('Member affinities and description')
      const toggle = screen.getByRole('button', { name: /Optional details/i })
      const action = screen.getByRole('button', { name: 'Clear' })
      const legend = fieldset.querySelector('legend')

      expect(toggle).toHaveAttribute('aria-expanded', 'false')
      expect(toggle).toHaveClass(
        'ui-field-legend-disclosure',
        'ui-field-legend-disclosure--rhythm-comfortable',
      )
      expect(hint.closest('button')).toBeNull()
      expect(legend).not.toContainElement(toggle)
      expect(legend).not.toContainElement(hint)
      expect(legend).not.toContainElement(action)
      expectDescribedByHint(fieldset, hint)
      expect(fieldset).toHaveAccessibleDescription('Member affinities and description')
      expect(fieldset).not.toHaveAccessibleName(/Clear/)
      expect(fieldset).not.toHaveAccessibleName(/Member affinities/)

      await user.tab()
      expect(toggle).toHaveFocus()

      await user.keyboard('{Enter}')
      expect(toggle).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByRole('textbox', { name: 'Entry' })).toBeInTheDocument()

      action.focus()
      expect(action).toHaveFocus()
    })

    it('keeps name-only collapsible groups without polluting the disclosure label', async () => {
      const user = userEvent.setup()
      render(
        <FieldGroup legend="Advanced" disclosure={{ variant: 'legend', defaultOpen: true }}>
          {sampleField}
        </FieldGroup>,
      )

      const fieldset = screen.getByRole('group', { name: 'Advanced' })
      const toggle = screen.getByRole('button', { name: 'Advanced' })
      expect(fieldset).not.toHaveAttribute('aria-describedby')
      await user.click(toggle)
      expect(toggle).toHaveAttribute('aria-expanded', 'false')
    })
  })

  describe('ArraySectionHeader', () => {
    it.each([
      {
        labelMode: 'visible' as const,
        hint: 'Add mechanical effects.',
        hintId: 'grants-visible-hint',
        inlineAdd: false,
        issueCount: 0,
        expectedName: /Grants/,
        expectedDescription: 'Add mechanical effects.',
        hasLegend: true,
      },
      {
        labelMode: 'srOnly' as const,
        hint: 'Add mechanical effects.',
        hintId: 'grants-sr-hint',
        inlineAdd: false,
        issueCount: 0,
        expectedName: /Grants/,
        expectedDescription: 'Add mechanical effects.',
        hasLegend: true,
      },
      {
        labelMode: 'anonymous' as const,
        hint: 'Add mechanical effects.',
        hintId: 'grants-anon-hint',
        inlineAdd: false,
        issueCount: 0,
        expectedName: undefined,
        expectedDescription: 'Add mechanical effects.',
        hasLegend: false,
      },
      {
        labelMode: 'visible' as const,
        hint: undefined,
        hintId: undefined,
        inlineAdd: true,
        issueCount: 0,
        expectedName: /Grants/,
        expectedDescription: undefined,
        hasLegend: true,
      },
      {
        labelMode: 'visible' as const,
        hint: 'Add mechanical effects.',
        hintId: 'grants-inline-hint',
        inlineAdd: true,
        issueCount: 0,
        expectedName: /Grants/,
        expectedDescription: 'Add mechanical effects.',
        hasLegend: true,
      },
      {
        labelMode: 'visible' as const,
        hint: undefined,
        hintId: undefined,
        inlineAdd: false,
        issueCount: 1,
        expectedName: /^Grants$/,
        expectedDescription: undefined,
        hasLegend: true,
      },
    ])(
      '$labelMode hint=$hint inlineAdd=$inlineAdd issues=$issueCount',
      ({
        labelMode,
        hint,
        hintId,
        inlineAdd,
        issueCount,
        expectedName,
        expectedDescription,
        hasLegend,
      }) => {
        const describedBy = hint && hintId ? hintId : undefined
        const { container } = renderArrayInFieldset(
          {
            ...baseArrayHeaderProps(),
            labelMode,
            hint,
            hintId,
            addActionLayout: inlineAdd ? 'inline' : 'stacked',
            arrayIssueCount: issueCount,
            invalidRowCount: issueCount,
            addControl: inlineAdd ? <button type="button">Add grant</button> : undefined,
          },
          describedBy,
        )

        const fieldset = within(container).getByRole('group')
        if (expectedName) {
          expect(fieldset).toHaveAccessibleName(expectedName)
        } else {
          expect(container.querySelector('legend')).toBeNull()
          expect(fieldset).not.toHaveAccessibleName(/Grants/)
        }

        if (expectedDescription) {
          const hintNode = screen.getByText(expectedDescription)
          expect(hintNode).toHaveAttribute('id', hintId)
          expectDescribedByHint(fieldset, hintNode)
          expect(fieldset).toHaveAccessibleDescription(expectedDescription)
          if (hasLegend) {
            expect(fieldset.querySelector('legend')).not.toContainElement(hintNode)
          }
        }

        if (inlineAdd) {
          const addButton = screen.getByRole('button', { name: 'Add grant' })
          expect(fieldset.querySelector('legend')).not.toContainElement(addButton)
          expect(fieldset).not.toHaveAccessibleName(/Add grant/)
          expect(addButton.closest(legendActionSlotSelector)).toBeTruthy()
        }

        if (issueCount > 0) {
          const issueLink = screen.getByRole('button', {
            name: 'Review 1 issue in 1 row in Grants',
          })
          expect(fieldset.querySelector('legend')).not.toContainElement(issueLink)
          expect(fieldset).not.toHaveAccessibleName(/Review/)
          expect(issueLink.closest('[data-field-legend-label-chrome]')).toBeTruthy()
        }
      },
    )
  })

  describe('CompositeGroup fieldset path', () => {
    it.each([
      {
        case: 'hint only',
        heading: { label: 'Suggested ability scores', hint: 'Drag to reorder.' },
        actionName: undefined,
        expectedDescription: 'Drag to reorder.',
      },
      {
        case: 'name only',
        heading: { label: 'Speed' },
        actionName: undefined,
        expectedDescription: undefined,
      },
      {
        case: 'hint and trailing action',
        heading: {
          label: 'Armor',
          hint: 'One suit of body armor.',
          action: <button type="button">Add armor</button>,
        },
        actionName: 'Add armor',
        expectedDescription: 'One suit of body armor.',
      },
    ])('$case', ({ heading, actionName, expectedDescription }) => {
      const { container } = render(
        <CompositeGroup heading={heading}>
          <div>body</div>
        </CompositeGroup>,
      )

      const fieldset = container.querySelector('fieldset')!
      const legend = legendElement(fieldset)
      expect(fieldset).toHaveAccessibleName(heading.label)

      if (expectedDescription) {
        const hint = screen.getByText(expectedDescription)
        expect(legend).not.toContainElement(hint)
        expectDescribedByHint(fieldset, hint)
        expect(fieldset).toHaveAccessibleDescription(expectedDescription)
      } else {
        expect(fieldset).not.toHaveAttribute('aria-describedby')
      }

      if (actionName) {
        const action = screen.getByRole('button', { name: actionName })
        expect(legend).not.toContainElement(action)
        expect(fieldset).not.toHaveAccessibleName(new RegExp(actionName, 'i'))
        expect(action.closest(legendActionSlotSelector)).toBeTruthy()
      }
    })
  })

  describe('unique hint ids and valid description references', () => {
    it('assigns distinct hint ids and aria-describedby per sibling fieldset', () => {
      render(
        <>
          <FieldGroup legend="One" hint="First hint.">
            {sampleField}
          </FieldGroup>
          <FieldGroup legend="Two" hint="Second hint.">
            <TextField id="matrix-demo-2" label="Other" />
          </FieldGroup>
        </>,
      )

      const firstFieldset = screen.getByRole('group', { name: 'One' })
      const secondFieldset = screen.getByRole('group', { name: 'Two' })
      const firstHint = screen.getByText('First hint.')
      const secondHint = screen.getByText('Second hint.')

      expect(firstHint.id).not.toBe(secondHint.id)
      expectDescribedByHint(firstFieldset, firstHint)
      expectDescribedByHint(secondFieldset, secondHint)
      expect(firstFieldset.getAttribute('aria-describedby')).not.toBe(
        secondFieldset.getAttribute('aria-describedby'),
      )
    })
  })
})
