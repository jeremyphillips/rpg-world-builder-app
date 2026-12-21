import { describe, expect, it } from 'vitest'

import {
  groupedEndLabelSegmentShellClasses,
  groupedSelectSegmentShellClasses,
  groupedValueSlotClasses,
  selectCaretSlotClasses,
  selectTriggerShellClasses,
  selectValueSlotGhostClasses,
  selectValueSlotOverlayClasses,
} from '../select-compact-trigger.variants'

describe('select-compact-trigger variants', () => {
  it('keeps caret slot on semantic field-group caret class', () => {
    expect(selectCaretSlotClasses('md', { groupedStart: false })).toContain(
      'ui-field-group__caret-slot',
    )
  })

  it('uses height-only grouped select shells with p-0', () => {
    expect(groupedSelectSegmentShellClasses('md', 'end', { surfaceRole: 'unit' })).toContain(
      'ui-field-group__segment',
    )
    expect(groupedSelectSegmentShellClasses('md', 'end', { surfaceRole: 'unit' })).toContain(
      'ui-field-group--md',
    )
    expect(groupedSelectSegmentShellClasses('md', 'end', { surfaceRole: 'unit' })).toContain(
      'ui-field-group__segment--surface-faint',
    )
    expect(groupedSelectSegmentShellClasses('md', 'end', { surfaceRole: 'unit' })).not.toContain(
      'py-1.5',
    )
  })

  it('uses semantic trigger shell for standalone selects', () => {
    expect(selectTriggerShellClasses('md', { grouped: false, groupedPosition: 'end' })).toContain(
      'ui-field-control--trigger',
    )
    expect(selectTriggerShellClasses('md', { grouped: false, groupedPosition: 'end' })).toContain(
      'ui-field-control--md',
    )
  })

  it('applies digit min-width only in the value slot', () => {
    const classes = groupedValueSlotClasses('md', { position: 'start', digits: 2 })
    expect(classes).toContain('ui-select-value--digits-2')
    expect(classes).toContain('tabular-nums')
    expect(classes).toContain('ui-field-group__value-slot')
    expect(classes).toContain('ui-field-group__value-slot--start')
    expect(classes).not.toContain('pe-1')
  })

  it('names the value-slot ghost, overlay, and sizing grid', () => {
    expect(selectValueSlotGhostClasses('md')).toBe('ui-select-value__ghost')
    expect(selectValueSlotGhostClasses('sm')).not.toMatch(/\btext-(xs|sm|md|base)\b/)
    expect(selectValueSlotOverlayClasses()).toBe('ui-select-value__overlay')
    expect(
      groupedValueSlotClasses('md', { position: 'end', trailing: 'slot', textSizing: true }),
    ).toContain('ui-select-value')
  })

  it('uses end trailing-slot padding for grouped end selects', () => {
    const classes = groupedValueSlotClasses('md', {
      position: 'end',
      trailing: 'slot',
      textSizing: true,
    })
    expect(classes).toContain('ui-select-value')
    expect(classes).toContain('ui-field-group__value-slot--end-slot')
    expect(classes).not.toContain('pe-2.5')
  })

  it('uses end content padding for grouped label value slots', () => {
    const classes = groupedValueSlotClasses('md', { position: 'end', trailing: 'content' })
    expect(classes).toContain('ui-field-group__value-slot--end')
  })

  it('uses end label segment shells with semantic segment class', () => {
    expect(groupedEndLabelSegmentShellClasses('md')).toContain('ui-field-group__segment')
    expect(groupedEndLabelSegmentShellClasses('md')).toContain('ui-field-group--md')
  })

  it('uses fill modifier for standalone prose value slots only', () => {
    const standalone = groupedValueSlotClasses('md', { position: 'standalone', prose: true })
    expect(standalone).toContain('ui-field-group__value-slot--fill')
    expect(standalone).toContain('ui-field-group__value-slot--standalone')
    expect(standalone).not.toContain('flex-1')

    const groupedEnd = groupedValueSlotClasses('md', { position: 'end', prose: true })
    expect(groupedEnd).toContain('ui-field-group__value-slot--end')
    expect(groupedEnd).not.toContain('ui-field-group__value-slot--fill')
  })
})
