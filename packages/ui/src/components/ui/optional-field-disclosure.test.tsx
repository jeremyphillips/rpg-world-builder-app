import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations } from '@rpg/ui/test-utils'
import { describe, expect, it, vi } from 'vitest'

import { FieldRowAnatomyProvider } from './field-row-anatomy.context'
import { TextareaField } from './textarea-field'
import { OptionalFieldDisclosure } from './optional-field-disclosure.client'

function renderDisclosure({
  open = false,
  value = '',
  onOpenChange = vi.fn(),
  onRemove = vi.fn(),
  onChange = vi.fn(),
}: {
  open?: boolean
  value?: string
  onOpenChange?: (open: boolean) => void
  onRemove?: () => void
  onChange?: (value: string) => void
} = {}) {
  return render(
    <OptionalFieldDisclosure
      controlId="note-field"
      fieldLabel="Additional behavior"
      addLabel="Add additional behavior"
      addAccessibleName="Add additional behavior"
      removeLabel="Remove"
      removeAccessibleName="Remove Additional behavior"
      open={open}
      onOpenChange={onOpenChange}
      onRemove={onRemove}
      size="sm"
    >
      <TextareaField
        id="note-field"
        label="Additional behavior"
        labelVisibility="srOnly"
        placeholder="Describe behavior not modeled above..."
        rows={3}
        width="full"
        size="sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </OptionalFieldDisclosure>,
  )
}

describe('OptionalFieldDisclosure', () => {
  it('renders the add control when collapsed', () => {
    renderDisclosure()

    const addButton = screen.getByRole('button', { name: 'Add additional behavior' })
    expect(addButton).toBeInTheDocument()
    expect(addButton).toHaveClass(
      'text-foreground',
      'text-action-standalone',
      'ui-button__text--sm',
    )
    expect(addButton).not.toHaveClass('hover:bg-accent')
    expect(screen.queryByRole('textbox', { name: 'Additional behavior' })).not.toBeInTheDocument()
  })

  it('opens on add and shows the field header plus control', async () => {
    const onOpenChange = vi.fn()
    const user = userEvent.setup()
    renderDisclosure({ onOpenChange })

    await user.click(screen.getByRole('button', { name: 'Add additional behavior' }))

    expect(onOpenChange).toHaveBeenCalledWith(true)
  })

  it('renders expanded content with remove action', async () => {
    const onRemove = vi.fn()
    const user = userEvent.setup()
    const { container } = renderDisclosure({ open: true, onRemove })

    expect(screen.getByRole('textbox', { name: 'Additional behavior' })).toBeInTheDocument()

    const removeButton = screen.getByRole('button', { name: 'Remove Additional behavior' })
    const headerSubject = container.querySelector('[aria-hidden]')
    expect(headerSubject).toHaveTextContent('Additional behavior')
    expect(removeButton).toHaveClass(
      'text-foreground',
      'text-action-standalone',
      'ui-button__text--xs',
    )
    expect(headerSubject?.closest('label')).toBeNull()
    expect(headerSubject?.parentElement?.parentElement).toHaveClass('items-center')
    expect(container.querySelector('.flex.flex-col.gap-1')).toBeNull()

    await user.click(removeButton)
    expect(onRemove).toHaveBeenCalledOnce()
  })

  function renderLabeledOpenHint(options: {
    inAnatomyRow?: boolean
    hint: string
    size?: 'md' | 'sm'
  }) {
    const disclosure = (
      <OptionalFieldDisclosure
        controlId="proficiency"
        fieldLabel="Proficiency bonus"
        addLabel="Proficiency bonus"
        addAccessibleName="Proficiency bonus"
        removeLabel="Remove proficiency bonus"
        removeAccessibleName="Remove proficiency bonus"
        open
        labeled
        hint={options.hint}
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size={options.size ?? 'md'}
      >
        {null}
      </OptionalFieldDisclosure>
    )
    if (options.inAnatomyRow) {
      return render(<FieldRowAnatomyProvider>{disclosure}</FieldRowAnatomyProvider>)
    }
    return render(disclosure)
  }

  it.each([
    { label: 'standalone stack', inAnatomyRow: false },
    { label: 'anatomy row', inAnatomyRow: true },
  ])('renders labeled open hint once in the message region on $label', ({ inAnatomyRow }) => {
    const hint = 'Adds +3 to DC.'
    const { container } = renderLabeledOpenHint({ inAnatomyRow, hint })

    const hints = screen.getAllByText(hint)
    expect(hints).toHaveLength(1)
    expect(hints[0]?.closest('[data-field-message-region]')).not.toBeNull()
    expect(hints[0]?.closest('[data-field-control-region]')).toBeNull()
    expect(hints[0]).toHaveClass('text-style-field-hint')
    expect(hints[0]).toHaveAttribute('id', 'proficiency-hint')

    if (inAnatomyRow) {
      expect(container.querySelector('[data-field-row-participant]')).not.toBeNull()
    }
  })

  it('maps hint typography to presentation size', () => {
    renderLabeledOpenHint({ hint: 'Compact guidance.', size: 'sm' })
    expect(screen.getByText('Compact guidance.')).toHaveClass('text-style-field-hint--sm')
  })

  it('drops open hint from the message region when disclosure closes', () => {
    const { rerender } = renderLabeledOpenHint({ hint: 'Adds +3 to DC.' })
    expect(screen.getByText('Adds +3 to DC.')).toBeInTheDocument()

    rerender(
      <OptionalFieldDisclosure
        controlId="proficiency"
        fieldLabel="Proficiency bonus"
        addLabel="Proficiency bonus"
        addAccessibleName="Proficiency bonus"
        removeLabel="Remove proficiency bonus"
        removeAccessibleName="Remove proficiency bonus"
        open={false}
        labeled
        hint="Adds +3 to DC."
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="md"
      >
        {null}
      </OptionalFieldDisclosure>,
    )
    expect(screen.queryByText('Adds +3 to DC.')).not.toBeInTheDocument()
  })

  it('updates open hint content while disclosure stays open', () => {
    const { rerender } = render(
      <OptionalFieldDisclosure
        controlId="proficiency"
        fieldLabel="Proficiency bonus"
        addLabel="Proficiency bonus"
        addAccessibleName="Proficiency bonus"
        removeLabel="Remove proficiency bonus"
        removeAccessibleName="Remove proficiency bonus"
        open
        labeled
        hint="Adds +2 to DC."
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="md"
      >
        {null}
      </OptionalFieldDisclosure>,
    )

    rerender(
      <OptionalFieldDisclosure
        controlId="proficiency"
        fieldLabel="Proficiency bonus"
        addLabel="Proficiency bonus"
        addAccessibleName="Proficiency bonus"
        removeLabel="Remove proficiency bonus"
        removeAccessibleName="Remove proficiency bonus"
        open
        labeled
        hint="Adds proficiency bonus once challenge rating is set."
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="md"
      >
        {null}
      </OptionalFieldDisclosure>,
    )

    expect(screen.queryByText('Adds +2 to DC.')).not.toBeInTheDocument()
    const hint = screen.getByText('Adds proficiency bonus once challenge rating is set.')
    expect(hint.closest('[data-field-message-region]')).not.toBeNull()
  })

  it('prefers error over hint in the message track', () => {
    render(
      <OptionalFieldDisclosure
        controlId="proficiency"
        fieldLabel="Proficiency bonus"
        addLabel="Proficiency bonus"
        addAccessibleName="Proficiency bonus"
        removeLabel="Remove proficiency bonus"
        removeAccessibleName="Remove proficiency bonus"
        open
        labeled
        hint="Adds +2 to DC."
        error="Required."
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="md"
      >
        {null}
      </OptionalFieldDisclosure>,
    )
    expect(screen.getByText('Required.')).toBeInTheDocument()
    expect(screen.queryByText('Adds +2 to DC.')).not.toBeInTheDocument()
  })

  it('links control-less remove action to the hint id', () => {
    renderLabeledOpenHint({ hint: 'Adds +3 to DC.' })
    expect(screen.getByRole('button', { name: 'Remove proficiency bonus' })).toHaveAttribute(
      'aria-describedby',
      'proficiency-hint',
    )
  })

  it('renders hoisted hint in the row message region when open', () => {
    const { container } = render(
      <FieldRowAnatomyProvider>
        <OptionalFieldDisclosure
          controlId="note-field"
          fieldLabel="Long range"
          addLabel="Add long range"
          addAccessibleName="Add long range"
          removeLabel="Remove"
          removeAccessibleName="Remove"
          open
          onOpenChange={vi.fn()}
          onRemove={vi.fn()}
          size="md"
          hint="Disadvantage beyond normal range."
        >
          <TextareaField
            id="note-field"
            label="Long range"
            labelVisibility="srOnly"
            rows={1}
            width="full"
            size="md"
            value=""
            onChange={vi.fn()}
          />
        </OptionalFieldDisclosure>
      </FieldRowAnatomyProvider>,
    )

    const participant = container.querySelector('[data-field-row-participant]')
    if (!participant) throw new Error('expected row participant')
    const hint = screen.getByText('Disadvantage beyond normal range.')
    expect(hint.closest('[data-field-message-region]')).not.toBeNull()
    expect(hint.closest('[data-field-control-region]')).toBeNull()
    expect(hint).toHaveAttribute('id', 'note-field-hint')
    expect(hint).toHaveClass('text-style-field-hint')
  })

  it('omits the message region when labeled open disclosure has no track content', () => {
    const { container } = render(
      <OptionalFieldDisclosure
        controlId="proficiency"
        fieldLabel="Proficiency bonus"
        addLabel="Proficiency bonus"
        addAccessibleName="Proficiency bonus"
        removeLabel="Remove proficiency bonus"
        removeAccessibleName="Remove proficiency bonus"
        open
        labeled
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="md"
      >
        {null}
      </OptionalFieldDisclosure>,
    )
    expect(container.querySelector('[data-field-message-region]')).toBeNull()
  })

  it('uses comfortable default geometry for standalone collapsed add actions', () => {
    render(
      <OptionalFieldDisclosure
        controlId="note-field"
        fieldLabel="Additional behavior"
        addLabel="Add additional behavior"
        addAccessibleName="Add additional behavior"
        removeLabel="Remove"
        removeAccessibleName="Remove"
        open={false}
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="md"
      >
        {null}
      </OptionalFieldDisclosure>,
    )

    expect(screen.getByRole('button', { name: 'Add additional behavior' })).toHaveClass(
      'ui-button__text--default',
    )
  })

  it('uses xs text geometry for standalone collapsed add actions at xs control scale', () => {
    render(
      <OptionalFieldDisclosure
        controlId="spell-field"
        fieldLabel="Spell"
        addLabel="Pin specific spell"
        addAccessibleName="Pin specific spell"
        removeLabel="Clear"
        removeAccessibleName="Clear"
        open={false}
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="xs"
      >
        {null}
      </OptionalFieldDisclosure>,
    )

    expect(screen.getByRole('button', { name: 'Pin specific spell' })).toHaveClass(
      'ui-button__text--xs',
    )
  })

  it('uses inline xs disclosure actions with matching emphasis', () => {
    const disclosureActionEmphasisClasses = [
      'ui-button__text--xs',
      'text-action-standalone',
      'text-foreground',
      'font-body-emphasis',
    ] as const

    const { unmount: unmountCollapsed } = render(
      <OptionalFieldDisclosure
        controlId="note-field"
        fieldLabel="Additional behavior"
        addLabel="Add additional behavior"
        addAccessibleName="Add additional behavior"
        removeLabel="Remove"
        removeAccessibleName="Remove"
        open={false}
        labeled
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="md"
      >
        {null}
      </OptionalFieldDisclosure>,
    )
    const addButton = screen.getByRole('button', { name: 'Add additional behavior' })
    unmountCollapsed()

    const { unmount: unmountOpen } = renderDisclosure({ open: true })
    const removeButton = screen.getByRole('button', { name: 'Remove Additional behavior' })
    unmountOpen()

    for (const className of disclosureActionEmphasisClasses) {
      expect(addButton).toHaveClass(className)
      expect(removeButton).toHaveClass(className)
    }
  })

  it.each([
    { label: 'collapsed', open: false },
    { label: 'open', open: true },
  ])('renders labeled summary at sm scale when $label', ({ open }) => {
    render(
      <OptionalFieldDisclosure
        controlId="movement"
        fieldLabel="Movement"
        addLabel="Override movement"
        addAccessibleName="Override movement"
        removeLabel="Clear override"
        removeAccessibleName="Clear override"
        open={open}
        labeled
        summary="Inherits · Walk 20 ft."
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="sm"
      >
        {open ? <p>Movement controls</p> : null}
      </OptionalFieldDisclosure>,
    )

    const leading = screen.getByText('Inherits ·', { exact: false })
    const summaryLine = leading.closest('p')
    expect(summaryLine).toHaveClass('text-style-field-supporting--sm')
  })

  it('uses rhythm spacing on the row summary message region without anatomy padding', () => {
    const { container } = render(
      <FieldRowAnatomyProvider>
        <OptionalFieldDisclosure
          controlId="movement"
          fieldLabel="Movement"
          addLabel="Override movement"
          addAccessibleName="Override movement"
          removeLabel="Clear override"
          removeAccessibleName="Clear override"
          open={false}
          labeled
          summary="Inherits · Walk 30 ft."
          onOpenChange={vi.fn()}
          onRemove={vi.fn()}
          size="md"
        >
          {null}
        </OptionalFieldDisclosure>
      </FieldRowAnatomyProvider>,
    )

    const messageRegion = container.querySelector('[data-field-message-region]')
    expect(messageRegion).not.toBeNull()
    expect(messageRegion).not.toHaveClass('has-[*]:pt-1.5')
    expect(messageRegion).toHaveClass('in-data-[field-row-participant]:row-start-3')
  })

  it('renders labeled summary segments at md scale instead of caption', () => {
    render(
      <OptionalFieldDisclosure
        controlId="movement"
        fieldLabel="Movement"
        addLabel="Override movement"
        addAccessibleName="Override movement"
        removeLabel="Clear override"
        removeAccessibleName="Clear override"
        open={false}
        labeled
        summary="Inherits · Walk 30 ft."
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="md"
      >
        {null}
      </OptionalFieldDisclosure>,
    )

    const leading = screen.getByText('Inherits ·', { exact: false })
    expect(leading).toHaveClass('ui-field-supporting__leading')
    const summaryLine = leading.closest('p')
    expect(summaryLine).toHaveClass('ui-field-supporting', 'text-style-field-supporting--md')

    const value = screen.getByText('Walk 30 ft.')
    expect(value).toHaveClass('ui-field-supporting__value')
    expect(value).not.toHaveClass('text-style-caption')

    expect(screen.getByRole('button', { name: 'Override movement' })).toHaveClass(
      'ui-button__text--xs',
    )
  })

  it('keeps the header action on the label row when labeled and open', () => {
    const { container } = render(
      <OptionalFieldDisclosure
        controlId="damage"
        fieldLabel="Damage"
        addLabel="Override"
        addAccessibleName="Override Damage"
        addAction="edit"
        removeLabel="Clear override"
        removeAccessibleName="Clear Damage override"
        open
        labeled
        summary="Inherits · 1d8 slashing"
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="md"
      >
        <p>Damage controls</p>
      </OptionalFieldDisclosure>,
    )

    const headerRow = container.querySelector('[aria-hidden]')?.parentElement?.parentElement
    expect(headerRow).toHaveClass('items-center', 'justify-between')
    expect(headerRow).toContainElement(
      screen.getByRole('button', { name: 'Clear Damage override' }),
    )
    expect(screen.getByText('1d8 slashing')).toHaveClass('ui-field-supporting__value')
    expect(screen.getByText('Inherits ·', { exact: false })).toHaveClass(
      'ui-field-supporting__leading',
    )
  })

  it('uses the edit glyph and a full accessible name for a compact override action', () => {
    const { container } = render(
      <OptionalFieldDisclosure
        controlId="damage"
        fieldLabel="Damage"
        addLabel="Override"
        addAccessibleName="Override Damage"
        addAction="edit"
        removeLabel="Clear override"
        removeAccessibleName="Clear Damage override"
        open={false}
        labeled
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="md"
      >
        {null}
      </OptionalFieldDisclosure>,
    )

    const button = screen.getByRole('button', { name: 'Override Damage' })
    expect(button).toHaveTextContent('Override')
    expect(container.querySelector('[data-icon="pencil"]')).not.toBeNull()
  })

  it('places the open control on the row control track beside the label and remove action', () => {
    const { container } = render(
      <FieldRowAnatomyProvider>
        <OptionalFieldDisclosure
          controlId="note-field"
          fieldLabel="Cast at level"
          addLabel="Cast at a higher level"
          addAccessibleName="Cast at a higher level"
          removeLabel="Remove"
          removeAccessibleName="Remove"
          open
          onOpenChange={vi.fn()}
          onRemove={vi.fn()}
          size="md"
        >
          <TextareaField
            id="note-field"
            label="Cast at level"
            labelVisibility="srOnly"
            rows={1}
            width="full"
            size="md"
            value=""
            onChange={vi.fn()}
          />
        </OptionalFieldDisclosure>
      </FieldRowAnatomyProvider>,
    )

    const participant = container.querySelector('[data-field-row-participant]')
    const labelRegion = container.querySelector('[data-field-label-region]')
    const controlRegion = container.querySelector('[data-field-control-region]')
    expect(participant).toHaveClass('row-span-3', 'grid-rows-subgrid')
    expect(labelRegion?.querySelector('[aria-hidden]')).toHaveTextContent('Cast at level')
    expect(labelRegion).toContainElement(screen.getByRole('button', { name: 'Remove' }))
    expect(controlRegion).toContainElement(screen.getByRole('textbox', { name: 'Cast at level' }))
  })

  it('has no accessibility violations when collapsed', async () => {
    const { container } = renderDisclosure()
    await expectNoAxeViolations(container)
  })

  it('has no accessibility violations when expanded', async () => {
    const { container } = renderDisclosure({ open: true })
    await expectNoAxeViolations(container)
  })

  it('renders source preview above the open control and omits it when collapsed', () => {
    const { rerender } = render(
      <OptionalFieldDisclosure
        controlId="damage"
        fieldLabel="Damage"
        addLabel="Override"
        addAccessibleName="Override Damage"
        addAction="edit"
        removeLabel="Clear override"
        removeAccessibleName="Clear Damage override"
        open
        labeled
        sourcePreview={{ label: 'Weapon base damage', text: '1d8 slashing' }}
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="md"
      >
        <p>Damage controls</p>
      </OptionalFieldDisclosure>,
    )

    const sourceLabel = screen.getByText('Weapon base damage:')
    expect(sourceLabel).toHaveClass('ui-field-supporting__leading')
    const sourceLine = sourceLabel.closest('p')
    expect(sourceLine).toHaveClass('ui-field-supporting', 'text-style-field-supporting--md')

    const sourceValue = screen.getByText('1d8 slashing')
    expect(sourceValue).toHaveClass('ui-field-supporting__value')
    expect(screen.getByText('Damage controls')).toBeInTheDocument()

    rerender(
      <OptionalFieldDisclosure
        controlId="damage"
        fieldLabel="Damage"
        addLabel="Override"
        addAccessibleName="Override Damage"
        addAction="edit"
        removeLabel="Clear override"
        removeAccessibleName="Clear Damage override"
        open={false}
        labeled
        sourcePreview={{ label: 'Weapon base damage', text: '1d8 slashing' }}
        onOpenChange={vi.fn()}
        onRemove={vi.fn()}
        size="md"
      >
        {null}
      </OptionalFieldDisclosure>,
    )

    expect(screen.queryByText('Weapon base damage')).not.toBeInTheDocument()
    expect(screen.queryByText('1d8 slashing')).not.toBeInTheDocument()
  })
})
