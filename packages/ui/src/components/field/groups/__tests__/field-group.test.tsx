import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { writeGroupCollapseOpen } from '../../../../form/config/group-collapse-storage.lib'

import {
  fieldAnatomyStackVariants,
  resolveFieldGroupBodyRelationshipClassName,
} from '../../anatomy/field.variants'

import { Badge } from '../../../status/badge'

import { FieldGroup } from '../field-group'
import { TextField } from '../../text-field/text-field'

function fieldStack(fieldset: HTMLElement): HTMLElement | null {
  return fieldset.querySelector('div.flex.flex-col.gap-6, div.flex.flex-col.gap-4')
}

const LEGEND_TITLE_TYPOGRAPHY_SELECTOR =
  '.ui-field-legend--section, .ui-field-legend--subsection, .ui-field-legend--section--compact, .ui-field-legend--subsection--compact, .ui-field-label[data-field-presentation-size]'

function visibleLabelTextNode(labelText: string): HTMLElement {
  const matches = screen.getAllByText(labelText)
  const visible =
    matches.find((node) => node.closest('.sr-only') === null && node.closest('legend') === null) ??
    matches.find((node) => node.closest('.sr-only') === null) ??
    matches[0]
  expect(visible).toBeTruthy()
  return visible as HTMLElement
}

function legendTitleTypographyNode(labelText: string): HTMLElement {
  const label = visibleLabelTextNode(labelText)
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

const BODY_RELATIONSHIP_COMFORTABLE = resolveFieldGroupBodyRelationshipClassName('comfortable')
const BODY_RELATIONSHIP_COMPACT = resolveFieldGroupBodyRelationshipClassName('compact')

function bodyRelationshipWrapper(fieldset: HTMLElement): HTMLElement | null {
  return fieldset.querySelector(
    [
      ':scope > div.ui-field-group-body-relationship',
      ':scope [data-state] > div.ui-field-group-body-relationship',
      ':scope [data-state] div.ui-field-group-body-relationship',
    ].join(', '),
  )
}

function expectBodyRelationship(fieldset: HTMLElement, rhythm: 'compact' | 'comfortable'): void {
  const className = rhythm === 'compact' ? BODY_RELATIONSHIP_COMPACT : BODY_RELATIONSHIP_COMFORTABLE
  expect(bodyRelationshipWrapper(fieldset)).toHaveClass(...className.split(/\s+/))
}

function expectFieldGroupDescribedByHint(fieldset: HTMLElement, hint: HTMLElement): void {
  const describedBy = fieldset.getAttribute('aria-describedby')
  expect(describedBy).toBeTruthy()
  const target = document.getElementById(describedBy!)
  expect(target).toBeTruthy()
  expect(target).toContainElement(hint)
}

describe('FieldGroup', () => {
  it('renders a group named by its legend', () => {
    render(
      <FieldGroup legend="Character basics">
        <TextField id="name" label="Name" />
      </FieldGroup>,
    )
    expect(screen.getByRole('group', { name: /Character basics/ })).toBeInTheDocument()
    expect(legendTitleTypographyNode('Character basics')).toHaveClass(
      'ui-field-legend',
      'ui-field-legend--section',
    )
    expect(screen.getByText('Character basics').closest('legend')).not.toHaveClass(
      'ui-field-legend',
    )
  })

  it('keeps an sr-only legend as the group name', () => {
    render(
      <FieldGroup legend="Armor & shield" legendSrOnly>
        <TextField id="armor" label="Armor" />
      </FieldGroup>,
    )
    const legend = screen.getByText('Armor & shield').closest('legend')
    expect(screen.getByRole('group', { name: 'Armor & shield' })).toBeInTheDocument()
    expect(legend).toHaveClass('sr-only')
    expect(legend).not.toHaveClass('w-full')
  })

  it('renders an optional description', () => {
    render(
      <FieldGroup legend="Character basics" hint="Shown on your sheet.">
        <TextField id="name" label="Name" />
      </FieldGroup>,
    )
    const hint = screen.getByText('Shown on your sheet.')
    expect(hint).toBeInTheDocument()
    const fieldset = screen.getByRole('group', { name: /Character basics/ })
    const legend = screen.getByText('Character basics').closest('legend')
    expect(legend).toHaveClass('w-full')
    expect(legend).not.toHaveClass('ui-field-legend')
    expect(legend).not.toContainElement(hint)
    expectFieldGroupDescribedByHint(fieldset, hint)
    expect(legendTitleTypographyNode('Character basics')).toHaveClass(
      'ui-field-legend',
      'ui-field-legend--section',
    )
    expect(legend?.firstElementChild).not.toHaveClass('mb-5')
    expectBodyRelationship(fieldset, 'comfortable')
    expect(screen.getByText('Shown on your sheet.')).toHaveClass(
      'ui-field-description',
      'ui-field-description--section',
    )
    expect(screen.getByText('Shown on your sheet.')).not.toHaveClass('text-style-body')
    expect(screen.getByText('Shown on your sheet.')).not.toHaveClass('mb-3')
  })

  it('applies section body gap outside the legend when there is no description', () => {
    render(
      <FieldGroup legend="Character basics">
        <TextField id="name" label="Name" />
      </FieldGroup>,
    )

    const fieldset = screen.getByRole('group', { name: /Character basics/ })
    expect(screen.getByText('Character basics').closest('legend')).not.toHaveClass('mb-5')
    expectBodyRelationship(fieldset, 'comfortable')
  })

  it('uses the same comfortable body relationship for subsection legends with a description', () => {
    render(
      <FieldGroup legend="Damage" legendSize="subsection" hint="Primary damage dice.">
        <TextField id="damage-dice" label="Dice" />
      </FieldGroup>,
    )

    const fieldset = screen.getByRole('group', { name: /Damage/ })
    const hint = screen.getByText('Primary damage dice.')
    expect(hint.closest('legend')).toBeNull()
    expectFieldGroupDescribedByHint(fieldset, hint)
    expect(hint).toHaveClass('ui-field-description', 'ui-field-description--subsection')
    expectBodyRelationship(fieldset, 'comfortable')
  })

  it('stacks sibling fields with a gap-based column rhythm', () => {
    render(
      <FieldGroup legend="Character basics">
        <TextField id="name" label="Name" />
        <TextField id="bio" label="Bio" />
      </FieldGroup>,
    )
    const stack = fieldStack(screen.getByRole('group', { name: /Character basics/ }))
    expect(stack).toHaveClass('flex', 'flex-col', 'gap-6')
  })

  it('applies compact legend typography, body spacing, and stack rhythm', () => {
    render(
      <FieldGroup legend="Basics" density="compact" hint="Help copy.">
        <TextField id="name" label="Name" size="sm" />
      </FieldGroup>,
    )

    const fieldset = screen.getByRole('group', { name: /Basics/ })
    const legend = screen.getByText('Basics').closest('legend')
    expect(legend).not.toHaveClass('ui-field-legend--section--compact')
    expect(legendTitleTypographyNode('Basics')).toHaveClass('ui-field-legend--section--compact')
    const hint = screen.getByText('Help copy.')
    expect(hint.closest('legend')).toBeNull()
    expectFieldGroupDescribedByHint(fieldset, hint)
    expectBodyRelationship(fieldset, 'compact')
    expect(hint).toHaveClass('ui-field-description', 'ui-field-description--section')

    const stack = fieldStack(fieldset)
    expect(stack).toHaveClass('flex', 'flex-col', 'gap-4')
  })

  it('applies subsection presentation without changing section body spacing', () => {
    render(
      <FieldGroup
        legend="Flat section"
        legendSize="section"
        headingScale="subsection"
        hint="Presentation-only subsection."
      >
        <TextField id="flat-section" label="Field" />
      </FieldGroup>,
    )

    const fieldset = screen.getByRole('group', { name: /Flat section/ })
    expect(legendTitleTypographyNode('Flat section')).toHaveClass('ui-field-legend--subsection')
    expect(screen.getByText('Presentation-only subsection.')).toHaveClass(
      'ui-field-description',
      'ui-field-description--subsection',
    )
    expectBodyRelationship(fieldset, 'comfortable')
  })

  it('renders a subsection legend at the smaller type scale', () => {
    render(
      <FieldGroup legend="Damage" legendSize="subsection">
        <TextField id="damage-dice" label="Dice" />
      </FieldGroup>,
    )
    expect(legendTitleTypographyNode('Damage')).toHaveClass('ui-field-legend--subsection')
    expect(screen.getByText('Damage').closest('legend')).not.toHaveClass(
      'ui-field-legend--subsection',
    )
  })

  it('replaces subsection type with comfortable field label and hint type', () => {
    render(
      <FieldGroup
        legend="Advanced options"
        hint="Optional tuning."
        legendSize="subsection"
        headingScale="field"
      >
        <TextField id="note" label="Note" />
      </FieldGroup>,
    )

    const title = legendTitleTypographyNode('Advanced options')
    expect(title).toHaveClass('ui-field-label', 'ui-field-label--copy')
    expect(title).toHaveAttribute('data-field-presentation-size', 'md')
    expect(title.className).not.toMatch(/ui-field-legend/)
    const description = screen.getByText('Optional tuning.')
    expect(description).toHaveClass('ui-field-hint')
    expect(description).not.toHaveClass(
      'ui-field-description',
      'ui-field-description--subsection',
      'ui-field-description--compact',
      'text-style-body',
    )
    expect(description.closest('legend')).toBeNull()
    const fieldset = screen.getByRole('group', { name: /Advanced options/ })
    expectFieldGroupDescribedByHint(fieldset, description)
    expect(fieldset).toHaveClass(...fieldAnatomyStackVariants({ size: 'md' }).split(/\s+/))
    expect(bodyRelationshipWrapper(fieldset)).toBeNull()
  })

  it('replaces subsection type with compact field label and hint type', () => {
    render(
      <FieldGroup
        legend="Advanced options"
        hint="Optional tuning."
        legendSize="subsection"
        headingScale="field"
        density="compact"
      >
        <TextField id="note-compact" label="Note" size="sm" />
      </FieldGroup>,
    )

    const title = legendTitleTypographyNode('Advanced options')
    expect(title).toHaveClass('ui-field-label', 'ui-field-label--copy')
    expect(title).toHaveAttribute('data-field-presentation-size', 'sm')
    expect(title.className).not.toMatch(/ui-field-legend/)
    const description = screen.getByText('Optional tuning.')
    expect(description).toHaveClass('ui-field-hint')
    expect(description.closest('[data-field-presentation-size="sm"]')).toBeTruthy()
    expect(description).not.toHaveClass('ui-field-description--compact')
    expect(description.closest('legend')).toBeNull()
    const fieldset = screen.getByRole('group', { name: /Advanced options/ })
    expectFieldGroupDescribedByHint(fieldset, description)
    expect(fieldset).toHaveClass(...fieldAnatomyStackVariants({ size: 'sm' }).split(/\s+/))
    expect(bodyRelationshipWrapper(fieldset)).toBeNull()
  })

  it('keeps disclosure affordances when a collapsible legend uses field scale', async () => {
    const user = userEvent.setup()
    render(
      <FieldGroup
        legend="Advanced options"
        hint="Optional tuning."
        legendSize="subsection"
        headingScale="field"
        disclosure={{ variant: 'legend', defaultOpen: false }}
      >
        <TextField id="note-disclosure" label="Note" />
      </FieldGroup>,
    )

    const title = legendTitleTypographyNode('Advanced options')
    expect(title).toHaveClass('ui-field-label', 'ui-field-label--copy')
    expect(title).toHaveAttribute('data-field-presentation-size', 'md')
    expect(title.className).not.toMatch(/ui-field-legend/)
    expect(screen.getByText('Optional tuning.')).toHaveClass('ui-field-hint')
    const trigger = screen.getByRole('button', { name: /Advanced options/i })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveClass(
      'ui-field-legend-disclosure',
      'ui-field-legend-disclosure--rhythm-comfortable',
    )
    const chevron = trigger.querySelector('[data-icon="chevron-down"]')
    expect(chevron).toBeTruthy()
    expect(chevron).not.toHaveClass('rotate-180')
    expect(screen.getByText('Optional tuning.').closest('button')).toBeNull()
    const fieldset = screen.getByRole('group', { name: /Advanced options/ })
    expect(screen.getByText('Optional tuning.')).toBeInTheDocument()
    expect(fieldset).toHaveClass(...fieldAnatomyStackVariants({ size: 'md' }).split(/\s+/))
    expect(bodyRelationshipWrapper(fieldset)).toBeNull()

    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(chevron).toHaveClass('rotate-180')
    expect(fieldset).toHaveClass(...fieldAnatomyStackVariants({ size: 'md' }).split(/\s+/))
    expect(bodyRelationshipWrapper(fieldset)).toBeNull()
  })

  it('vertically centers the legend disclosure caret for single-line legends', () => {
    render(
      <FieldGroup
        legend="Advanced options"
        legendSize="subsection"
        headingScale="field"
        disclosure={{ variant: 'legend', defaultOpen: false }}
      >
        <TextField id="proficient" label="Include proficiency bonus" />
      </FieldGroup>,
    )

    const trigger = screen.getByRole('button', { name: /Advanced options/i })
    expect(trigger).toHaveClass('ui-field-legend-disclosure')
    expect(trigger).not.toHaveClass('items-start')
  })

  it('applies field anatomy stack on the fieldset when headingScale is field', () => {
    render(
      <FieldGroup legend="Grants" headingScale="field">
        <TextField id="grant-type" label="Grant type" />
      </FieldGroup>,
    )
    const fieldset = screen.getByRole('group', { name: /Grants/ })
    expect(legendTitleTypographyNode('Grants')).toHaveClass(
      'ui-field-label',
      'ui-field-label--copy',
    )
    expect(legendTitleTypographyNode('Grants')).toHaveAttribute(
      'data-field-presentation-size',
      'md',
    )
    expect(screen.getByText('Grants').closest('legend')).not.toHaveAttribute(
      'data-field-presentation-size',
    )
    expect(screen.getByText('Grants').closest('legend')).not.toHaveClass('mb-1.5')
    expect(fieldset).toHaveClass(...fieldAnatomyStackVariants({ size: 'md' }).split(/\s+/))
    expect(fieldset).not.toHaveClass('ui-field-set')
    expect(bodyRelationshipWrapper(fieldset)).toBeNull()
  })

  it('defaults field-scale legend typography from section density', () => {
    render(
      <FieldGroup legend="Grants" headingScale="field">
        <TextField id="grant-type" label="Grant type" />
      </FieldGroup>,
    )
    expect(legendTitleTypographyNode('Grants')).toHaveAttribute(
      'data-field-presentation-size',
      'md',
    )

    render(
      <FieldGroup legend="Compact grants" headingScale="field" density="compact">
        <TextField id="grant-type-compact" label="Grant type" size="sm" />
      </FieldGroup>,
    )
    expect(legendTitleTypographyNode('Compact grants')).toHaveAttribute(
      'data-field-presentation-size',
      'sm',
    )
  })

  it('does not apply body gap when the group has no legend', () => {
    const { container } = render(
      <FieldGroup>
        <TextField id="name" label="Name" />
      </FieldGroup>,
    )
    const host = container.firstElementChild as HTMLElement
    expect(bodyRelationshipWrapper(host)).toBeNull()
  })

  it('does not render body spacing when the group has a legend but no body', () => {
    render(<FieldGroup legend="Empty">{null}</FieldGroup>)
    const fieldset = screen.getByRole('group', { name: /Empty/ })
    expect(bodyRelationshipWrapper(fieldset)).toBeNull()
    expect(fieldStack(fieldset)).toBeNull()
  })

  it('applies panel chrome on the field body', () => {
    render(
      <FieldGroup legend="Target" chrome={{ variant: 'panel' }}>
        <TextField id="target-kind" label="Kind" />
      </FieldGroup>,
    )
    const fieldset = screen.getByRole('group', { name: /Target/ })
    expect(fieldset).not.toHaveClass('rounded-md')
    const stack = fieldStack(fieldset)
    expect(stack).toHaveClass('rounded-md', 'border', 'p-4', 'bg-surface-subtle')
  })

  it('applies rail chrome on the field stack', () => {
    render(
      <FieldGroup legend="Effects" chrome={{ variant: 'rail' }}>
        <TextField id="effect-name" label="Effect" />
      </FieldGroup>,
    )
    const stack = fieldStack(screen.getByRole('group', { name: /Effects/ }))
    expect(stack).toHaveClass(
      'ui-field-rail',
      'ui-field-group-chrome--rail-comfortable',
      'ui-field-rail--tone-neutral',
    )
    expect(stack).not.toHaveClass('border-l-2')
  })

  it('applies divider top chrome on the fieldset', () => {
    render(
      <FieldGroup legend="Weapons" chrome={{ variant: 'divider', edge: 'top' }}>
        <TextField id="weapon-mode" label="Mode" />
      </FieldGroup>,
    )
    expect(screen.getByRole('group', { name: /Weapons/ })).toHaveClass(
      'ui-field-group-chrome--divider-top',
      'ui-field-group-chrome--divider-strength-default',
    )
  })

  it('renders a non-interactive legend accessory without changing the group name', () => {
    render(
      <FieldGroup
        legend="Starting point"
        legendAccessory={
          <Badge tone="neutral" size="sm" appearance="soft" aria-hidden>
            Customized
          </Badge>
        }
      >
        <TextField id="preset" label="Preset" labelVisibility="srOnly" />
      </FieldGroup>,
    )

    expect(screen.getByRole('group', { name: 'Starting point' })).toBeInTheDocument()
    expect(screen.getByText('Customized')).toBeInTheDocument()
    expect(screen.getByText('Customized').closest('legend')).toBeInTheDocument()
  })

  it('uses compact legend typography and trigger rhythm for legend disclosure groups', () => {
    render(
      <FieldGroup
        legend="Optional details"
        hint="Member affinities and description"
        density="compact"
        disclosure={{ variant: 'legend', defaultOpen: false }}
      >
        <TextField id="detail" label="Detail" size="sm" />
      </FieldGroup>,
    )

    const fieldset = screen.getByRole('group', { name: /Optional details/ })
    const legend = fieldset.querySelector('legend')
    expect(legend).not.toHaveClass('ui-field-legend--section--compact')
    expect(legendTitleTypographyNode('Optional details')).toHaveClass(
      'ui-field-legend--section--compact',
    )
    expect(screen.getByText('Member affinities and description').closest('button')).toBeNull()
    const trigger = screen.getByRole('button', { name: /Optional details/i })
    expect(trigger).toHaveClass(
      'ui-field-legend-disclosure',
      'ui-field-legend-disclosure--rhythm-compact',
    )
    expect(trigger).not.toHaveClass('ui-field-legend')
    expect(bodyRelationshipWrapper(fieldset)).toBeNull()
    const content = fieldset.querySelector('[data-state]')
    expect(content?.className).not.toMatch(/\bpt-|\bpb-/)
    expect(content?.className).not.toContain('text-sm')
  })

  it('applies the same compact body gap for open disclosure as static groups', async () => {
    const user = userEvent.setup()
    render(
      <FieldGroup
        legend="Optional details"
        hint="Support copy"
        density="compact"
        disclosure={{ variant: 'legend', defaultOpen: false }}
      >
        <TextField id="detail" label="Detail" size="sm" />
      </FieldGroup>,
    )

    const fieldset = screen.getByRole('group', { name: /Optional details/ })
    await user.click(screen.getByRole('button', { name: /Optional details/i }))
    expectBodyRelationship(fieldset, 'compact')
  })

  it('aligns a trailing legend action in the header end slot without changing body gap', () => {
    render(
      <FieldGroup
        legend="Starting point"
        density="compact"
        legendAction={
          <button type="button" className="test-legend-action">
            Set up manually
          </button>
        }
      >
        <TextField id="detail" label="Detail" size="sm" />
      </FieldGroup>,
    )

    const fieldset = screen.getByRole('group', { name: /Starting point/ })
    const action = screen.getByRole('button', { name: 'Set up manually' })
    const legend = screen.getByText('Starting point').closest('legend')
    expect(action).toHaveClass('test-legend-action')
    expect(action.parentElement).toHaveClass('shrink-0', 'justify-self-end')
    expect(legend).not.toContainElement(action)
    expect(action.closest('[data-field-legend-action]')).toBeTruthy()
    expectBodyRelationship(fieldset, 'compact')
  })

  it('keeps collapsible legend accessory outside the disclosure trigger', async () => {
    const user = userEvent.setup()
    render(
      <FieldGroup
        legend="Optional details"
        hint="Member affinities and description"
        legendAccessory={
          <Badge tone="neutral" size="sm" appearance="soft" aria-hidden>
            Status
          </Badge>
        }
        disclosure={{ variant: 'legend', defaultOpen: false }}
      >
        <TextField id="detail" label="Detail" />
      </FieldGroup>,
    )

    const fieldset = screen.getByRole('group', { name: /Optional details/ })
    const legend = fieldset.querySelector('legend')
    const toggle = screen.getByRole('button', { name: /Optional details/i })
    expect(legend).not.toContainElement(toggle)
    expect(toggle).not.toContainElement(screen.getByText('Status'))
    expect(legend).toContainElement(screen.getByText('Status'))

    await user.click(toggle)
    expect(screen.getByRole('textbox', { name: 'Detail' })).toBeInTheDocument()
  })

  it('ignores stored collapse state when persistOpen is false', () => {
    writeGroupCollapseOpen('form-session', 'organization-quick-create-optional-details', true)

    render(
      <FieldGroup
        id="organization-quick-create-optional-details"
        uiStateKey="form-session"
        legend="Optional details"
        disclosure={{ variant: 'legend', defaultOpen: false, persistOpen: false }}
      >
        <TextField id="detail" label="Detail" />
      </FieldGroup>,
    )

    expect(screen.getByRole('button', { name: /Optional details/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('toggles collapsible groups and drops body gap when closed', async () => {
    const user = userEvent.setup()
    render(
      <FieldGroup
        legend="Advanced"
        density="compact"
        disclosure={{ variant: 'legend', defaultOpen: true }}
      >
        <TextField id="advanced-field" label="Detail" size="sm" />
      </FieldGroup>,
    )

    const fieldset = screen.getByRole('group', { name: /Advanced/ })
    const content = fieldset.querySelector('[data-state]')
    expect(content).toHaveAttribute('data-state', 'open')
    expectBodyRelationship(fieldset, 'compact')
    await user.click(screen.getByRole('button', { name: /Advanced/ }))
    expect(content).toHaveAttribute('data-state', 'closed')
    expect(bodyRelationshipWrapper(fieldset)).toBeNull()
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <FieldGroup legend="Character basics">
        <TextField id="name" label="Name" />
      </FieldGroup>,
    )
    await expectNoAxeViolations(container)
  })

  itAxe('has no axe accessibility violations for panel chrome', async () => {
    const { container } = render(
      <FieldGroup legend="Target" chrome={{ variant: 'panel' }}>
        <TextField id="target-field" label="Kind" />
      </FieldGroup>,
    )
    await expectNoAxeViolations(container)
  })
})
