import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SELECT_CARET_SLOT_DATA_ATTR,
  SELECT_CONTENT_SCROLL_CLASS,
  SELECT_SIZING_LABEL_DATA_ATTR,
  SELECT_VALUE_SLOT_DATA_ATTR,
  SelectTrigger,
  SelectValue,
} from '../select.client'

function renderSelect(props: Record<string, unknown> = {}) {
  return render(
    <Select {...props}>
      <SelectTrigger aria-label="Alignment">
        <SelectValue placeholder="Choose…" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="lg">Lawful Good</SelectItem>
        <SelectItem value="n">Neutral</SelectItem>
      </SelectContent>
    </Select>,
  )
}

function renderDigitSelect(
  props: {
    value?: string
    digits?: 1 | 2 | 3
    grouped?: boolean
    groupedPosition?: 'start' | 'end'
    label?: string
  } = {},
) {
  const {
    value = '8',
    digits = 2,
    grouped = false,
    groupedPosition = 'end',
    label = 'Faces',
  } = props

  return render(
    <Select value={value}>
      <SelectTrigger
        aria-label={label}
        size="md"
        digits={digits}
        grouped={grouped}
        groupedPosition={groupedPosition}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="8">8</SelectItem>
        <SelectItem value="9">9</SelectItem>
        <SelectItem value="30">30</SelectItem>
      </SelectContent>
    </Select>,
  )
}

function renderSizingLabelSelect(
  props: {
    value?: string
    sizingLabel?: string
    grouped?: boolean
    groupedPosition?: 'start' | 'end'
    label?: string
  } = {},
) {
  const {
    value = 'gp',
    sizingLabel = 'GP',
    grouped = false,
    groupedPosition = 'end',
    label = 'Currency',
  } = props

  return render(
    <Select value={value}>
      <SelectTrigger
        aria-label={label}
        size="md"
        sizingLabel={sizingLabel}
        grouped={grouped}
        groupedPosition={groupedPosition}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="cp">CP</SelectItem>
        <SelectItem value="sp">SP</SelectItem>
        <SelectItem value="gp">GP</SelectItem>
      </SelectContent>
    </Select>,
  )
}

function caretSlot(trigger: HTMLElement) {
  return trigger.querySelector(`[${SELECT_CARET_SLOT_DATA_ATTR}]`)
}

function valueSlot(trigger: HTMLElement) {
  return trigger.querySelector(`[${SELECT_VALUE_SLOT_DATA_ATTR}]`)
}

function sizingGhost(trigger: HTMLElement) {
  return trigger.querySelector(`[${SELECT_SIZING_LABEL_DATA_ATTR}]`)
}

describe('Select', () => {
  it('emits semantic classes on listbox item, label, and separator', () => {
    render(
      <Select defaultOpen>
        <SelectTrigger aria-label="Currency">
          <SelectValue placeholder="Choose…" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Coin</SelectLabel>
            <SelectItem value="gp">GP</SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectItem value="pp">PP</SelectItem>
        </SelectContent>
      </Select>,
    )

    const item = screen.getByRole('option', { name: 'GP' })
    expect(item).toHaveClass('ui-select-item')
    expect(item.className).not.toMatch(/\bgrid\b/)
    expect(item.className).not.toMatch(/\bpy-1\.5\b/)
    expect(item.querySelector('.ui-select-item__indicator')).toBeTruthy()

    expect(screen.getByText('Coin')).toHaveClass('ui-select-label')
    expect(screen.getByText('Coin').className).not.toContain('text-muted-foreground')

    const separators = document.querySelectorAll('.ui-select-separator')
    expect(separators).toHaveLength(1)
    expect(separators[0]?.className).not.toContain('bg-border')
  })

  it('composes select portal content from popover chrome and motion utilities', () => {
    render(
      <Select defaultOpen>
        <SelectTrigger aria-label="Alignment">
          <SelectValue placeholder="Choose…" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="lg">Lawful Good</SelectItem>
        </SelectContent>
      </Select>,
    )

    const content = document.querySelector('.ui-popover-content--select')
    expect(content).not.toBeNull()
    expect(content).toHaveClass(
      'ui-popover-content',
      'shadow-md',
      'data-[state=open]:animate-in',
      'data-[state=closed]:animate-out',
    )
    expect(content?.className).not.toContain('border-border')
    expect(content?.className).not.toContain('bg-surface-lift')
    expect(SELECT_CONTENT_SCROLL_CLASS).toBe('ui-select-content__scroll')
  })

  it('renders the trigger with its placeholder', () => {
    renderSelect()
    const trigger = screen.getByLabelText('Alignment')
    expect(trigger).toHaveTextContent('Choose…')
  })

  it('shows the selected value when controlled', () => {
    renderSelect({ value: 'n' })
    expect(screen.getByLabelText('Alignment')).toHaveTextContent('Neutral')
  })

  it('uses ValueSlot + CaretSlot anatomy without root horizontal padding', () => {
    renderDigitSelect()

    const trigger = screen.getByLabelText('Faces')
    expect(trigger).toHaveClass(
      'ui-field-control',
      'ui-field-control--trigger',
      'ui-field-control--md',
    )

    const slot = valueSlot(trigger)
    expect(slot).toHaveClass(
      'ui-field-group__value-slot',
      'ui-field-group__value-slot--standalone-slot',
      'ui-select-value--digits-2',
      'tabular-nums',
    )
    expect(slot).toHaveTextContent('8')

    const caret = caretSlot(trigger)
    expect(caret).toHaveClass('ui-field-group__caret-slot')
    expect(caret?.querySelector('svg')).toHaveClass('ui-icon--lg')
  })

  it('applies grouped start caret inset without changing caret slot width', () => {
    renderDigitSelect({ grouped: true, groupedPosition: 'start', value: '30', digits: 2 })

    const trigger = screen.getByLabelText('Faces')
    expect(trigger).toHaveClass('ui-field-control--trigger-fit')

    const caret = caretSlot(trigger)
    expect(caret).toHaveClass(
      'ui-field-group__caret-slot',
      'ui-field-group__caret-slot--grouped-start',
    )
  })

  it('omits grouped start caret inset on end segments', () => {
    renderDigitSelect({ grouped: true, groupedPosition: 'end', value: '30', digits: 2 })

    const caret = caretSlot(screen.getByLabelText('Faces'))
    expect(caret).toHaveClass('ui-field-group__caret-slot')
    expect(caret).not.toHaveClass('ui-field-group__caret-slot--grouped-start')
  })

  it('keeps trigger width and caret slot position stable between 1- and 2-digit values', () => {
    const { rerender } = renderDigitSelect({ value: '9' })
    const trigger = screen.getByLabelText('Faces')
    const widthForOneDigit = trigger.getBoundingClientRect().width
    const columnLeftForOneDigit = caretSlot(trigger)?.getBoundingClientRect().left

    rerender(
      <Select value="30">
        <SelectTrigger aria-label="Faces" size="md" digits={2}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="9">9</SelectItem>
          <SelectItem value="30">30</SelectItem>
        </SelectContent>
      </Select>,
    )

    const nextTrigger = screen.getByLabelText('Faces')
    expect(nextTrigger).toHaveTextContent('30')
    expect(nextTrigger.getBoundingClientRect().width).toBe(widthForOneDigit)
    expect(caretSlot(nextTrigger)?.getBoundingClientRect().left).toBe(columnLeftForOneDigit)
  })

  it('reserves sizingLabel width from a hidden ghost label without clipping GP', () => {
    renderSizingLabelSelect({ value: 'gp', sizingLabel: 'GP' })

    const trigger = screen.getByLabelText('Currency')
    expect(trigger).toHaveTextContent('GP')
    expect(sizingGhost(trigger)).toHaveTextContent('GP')
    expect(sizingGhost(trigger)).toHaveAttribute('aria-hidden', 'true')
    expect(valueSlot(trigger)).toHaveClass('ui-select-value')
  })

  it('uses sizingLabel in the hidden ghost even when the selected value is shorter', () => {
    renderSizingLabelSelect({ value: 'gp', sizingLabel: 'Platinum' })

    const trigger = screen.getByLabelText('Currency')
    expect(trigger).toHaveTextContent('GP')
    expect(sizingGhost(trigger)).toHaveTextContent('Platinum')
    expect(sizingGhost(trigger)).toHaveClass('ui-select-value__ghost')
  })

  it('updates the sizing ghost when sizingLabel changes without changing caret slot classes', () => {
    const { rerender } = render(
      <Select value="gp">
        <SelectTrigger aria-label="Currency" size="md" sizingLabel="GP">
          <SelectValue />
        </SelectTrigger>
      </Select>,
    )
    const trigger = screen.getByLabelText('Currency')
    expect(sizingGhost(trigger)).toHaveTextContent('GP')
    const caretClasses = caretSlot(trigger)?.className

    rerender(
      <Select value="gp">
        <SelectTrigger aria-label="Currency" size="md" sizingLabel="Platinum">
          <SelectValue />
        </SelectTrigger>
      </Select>,
    )

    const nextTrigger = screen.getByLabelText('Currency')
    expect(sizingGhost(nextTrigger)).toHaveTextContent('Platinum')
    expect(caretSlot(nextTrigger)?.className).toBe(caretClasses)
    expect(caretSlot(nextTrigger)).toHaveClass('ui-field-group__caret-slot')
  })

  it('rejects digits and sizingLabel together', () => {
    expect(() =>
      render(
        <Select value="gp">
          <SelectTrigger aria-label="Invalid" size="md" digits={2} sizingLabel="GP">
            <SelectValue />
          </SelectTrigger>
        </Select>,
      ),
    ).toThrow('SelectTrigger: `digits`, `sizingLabel`, and `sizingLabels` are mutually exclusive.')
  })

  it('renders all sizingLabels as hidden ghosts', () => {
    render(
      <Select value="gp">
        <SelectTrigger aria-label="Currency" size="md" sizingLabels={['CP', 'GP', 'SP']}>
          <SelectValue />
        </SelectTrigger>
      </Select>,
    )

    const trigger = screen.getByLabelText('Currency')
    expect(trigger.querySelectorAll(`[${SELECT_SIZING_LABEL_DATA_ATTR}]`)).toHaveLength(3)
    expect(trigger).toHaveTextContent('GP')
  })

  it('sizes the trigger from the widest sizingLabels ghost', () => {
    render(
      <Select value="ww">
        <SelectTrigger aria-label="Glyph width" size="md" sizingLabels={['WW', 'iiii']}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ww">WW</SelectItem>
          <SelectItem value="iiii">iiii</SelectItem>
        </SelectContent>
      </Select>,
    )

    const multiGhostTrigger = screen.getByLabelText('Glyph width')
    const multiGhostWidth = multiGhostTrigger.getBoundingClientRect().width

    const { unmount } = render(
      <Select value="iiii">
        <SelectTrigger aria-label="Baseline" size="md" sizingLabel="iiii">
          <SelectValue />
        </SelectTrigger>
      </Select>,
    )
    const baselineWidth = screen.getByLabelText('Baseline').getBoundingClientRect().width
    unmount()

    expect(multiGhostWidth).toBeGreaterThanOrEqual(baselineWidth)
  })

  it('keeps trigger width and caret slot position stable when sizingLabels value changes', () => {
    const { rerender } = render(
      <Select value="cp">
        <SelectTrigger aria-label="Currency" size="md" sizingLabels={['CP', 'GP', 'SP']}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="cp">CP</SelectItem>
          <SelectItem value="gp">GP</SelectItem>
          <SelectItem value="sp">SP</SelectItem>
        </SelectContent>
      </Select>,
    )

    const trigger = screen.getByLabelText('Currency')
    const widthForCp = trigger.getBoundingClientRect().width
    const columnLeftForCp = caretSlot(trigger)?.getBoundingClientRect().left

    rerender(
      <Select value="gp">
        <SelectTrigger aria-label="Currency" size="md" sizingLabels={['CP', 'GP', 'SP']}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="cp">CP</SelectItem>
          <SelectItem value="gp">GP</SelectItem>
          <SelectItem value="sp">SP</SelectItem>
        </SelectContent>
      </Select>,
    )

    const nextTrigger = screen.getByLabelText('Currency')
    expect(nextTrigger).toHaveTextContent('GP')
    expect(nextTrigger.getBoundingClientRect().width).toBe(widthForCp)
    expect(caretSlot(nextTrigger)?.getBoundingClientRect().left).toBe(columnLeftForCp)
  })

  it('supports sizingLabel on grouped composite triggers', () => {
    renderSizingLabelSelect({ grouped: true, groupedPosition: 'end', sizingLabel: 'GP' })

    const trigger = screen.getByLabelText('Currency')
    expect(trigger).toHaveClass('ui-field-control--trigger-fit', 'ui-field-group__segment--end')
    expect(valueSlot(trigger)).toHaveClass(
      'ui-select-value',
      'ui-field-group__value-slot--end-slot',
    )
    expect(caretSlot(trigger)).toHaveClass('ui-field-group__caret-slot')
    expect(trigger).toHaveTextContent('GP')
  })

  it('uses the same caret glyph step for inline and digit triggers at md size', () => {
    const { unmount: unmountInline } = render(
      <Select>
        <SelectTrigger aria-label="Inline" size="md">
          <SelectValue placeholder="Choose…" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">A</SelectItem>
        </SelectContent>
      </Select>,
    )
    const inlineCaret = caretSlot(screen.getByLabelText('Inline'))?.querySelector('svg')
    expect(inlineCaret).toHaveClass('ui-icon--lg')
    unmountInline()

    render(
      <Select value="30">
        <SelectTrigger aria-label="Digit" size="md" digits={3}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="30">30</SelectItem>
        </SelectContent>
      </Select>,
    )
    const digitCaret = caretSlot(screen.getByLabelText('Digit'))?.querySelector('svg')
    expect(digitCaret).toHaveClass('ui-icon--lg')
  })

  itAxe('has no axe accessibility violations (closed)', async () => {
    const { container } = renderSelect()
    await expectNoAxeViolations(container)
  })
})
