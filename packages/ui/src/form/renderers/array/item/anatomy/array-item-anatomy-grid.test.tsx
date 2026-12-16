import { Icon } from '../../../../../components/ui/icon/icon'
import type { CSSProperties } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Field } from '../../../../../components/field/anatomy/field.client'
import { FieldLayout } from '../../../../../components/field/anatomy/field-layout'
import { Input } from '../../../../../components/field/primitives/input/input.client'
import { fieldRowParticipationClasses } from '../../../../../components/field/anatomy/field-root.lib'

import { ArrayItemAnatomyGrid } from './array-item-anatomy-grid.client'
import {
  queryControlTopByFieldName,
  readAnatomyTrackProbe,
} from './array-item-anatomy-track-probe.lib'

function stubRect(
  element: Element,
  rect: { top: number; height: number; left?: number; width?: number },
) {
  element.getBoundingClientRect = () =>
    ({
      x: rect.left ?? 0,
      y: rect.top,
      width: rect.width ?? 24,
      height: rect.height,
      top: rect.top,
      left: rect.left ?? 0,
      bottom: rect.top + rect.height,
      right: (rect.left ?? 0) + (rect.width ?? 24),
      toJSON: () => ({}),
    }) as DOMRect
}

function ParticipantField({
  id,
  label,
  error,
  style,
  className,
}: {
  id: string
  label: string
  error?: string
  style?: CSSProperties
  className?: string
}) {
  return (
    <Field.Root
      id={id}
      error={error}
      anatomy
      rowParticipation
      width="full"
      style={style}
      className={className}
    >
      <FieldLayout
        label={<Field.Label>{label}</Field.Label>}
        control={<Input id={id} aria-label={label} defaultValue="" />}
      />
    </Field.Root>
  )
}

describe('ArrayItemAnatomyGrid', () => {
  it('renders one parent anatomy grid with direct field participants and control-track chrome', () => {
    render(
      <ArrayItemAnatomyGrid
        fieldWidths={['md', 'auto']}
        grip={
          <button type="button" aria-label="Drag to reorder">
            <Icon name="grip-vertical" size="2xl" />
          </button>
        }
        actions={
          <button type="button" aria-label="Remove item">
            <Icon name="trash" size="2xl" />
          </button>
        }
      >
        <ParticipantField id="mode" label="Mode" />
        <ParticipantField id="speed" label="Speed" />
      </ArrayItemAnatomyGrid>,
    )

    const grid = document.querySelector('[data-array-item-anatomy-grid]')
    expect(grid).toBeTruthy()
    expect(grid).toHaveClass('grid-rows-[auto_auto_auto]')
    expect(grid).not.toHaveClass('field-row-anatomy-grid')

    const grip = document.querySelector('[data-array-item-anatomy-grip]') as HTMLElement | null
    const actions = document.querySelector(
      '[data-array-item-anatomy-actions]',
    ) as HTMLElement | null

    expect(grip?.style.gridColumn).toBe('1')
    expect(grip?.style.gridRow).toBe('1 / -1')
    expect(actions?.style.gridColumn).toBe('3')
    expect(actions?.style.gridRow).toBe('1 / -1')

    const fieldsCluster = document.querySelector('[data-array-item-fields-cluster]')
    expect(fieldsCluster).toBeTruthy()
    expect(fieldsCluster).toHaveClass('gap-x-3')
    expect(grip).toHaveClass('ui-collapsible-list-item__chrome')
    expect(actions).toHaveClass('ui-collapsible-list-item__chrome')
    expect(grip?.querySelector('button')).toBeTruthy()
    expect(actions?.querySelector('button')).toBeTruthy()

    const participants = grid?.querySelectorAll('[data-field-row-participant]')
    expect(participants).toHaveLength(2)

    const fields = grid?.querySelectorAll('[data-field-anatomy][data-field-row-participant]')
    expect(fields).toHaveLength(2)
    expect(fields?.[0]).toHaveClass(...fieldRowParticipationClasses.split(' '))
    expect((fields?.[0] as HTMLElement).style.gridColumn).toBe('1')
    expect((fields?.[0] as HTMLElement).style.gridRow).toBe('1 / -1')
    expect((fields?.[1] as HTMLElement).style.gridColumn).toBe('2')

    expect(grid).toHaveClass('ui-array-item-anatomy--grip')
    expect((grid as HTMLElement).style.gridTemplateColumns).toBe('')
    expect(screen.getByText('Mode')).toBeVisible()
    expect(screen.getByText('Speed')).toBeVisible()
  })

  it('reads chrome and control probes from rendered markup', () => {
    render(
      <ArrayItemAnatomyGrid
        fieldWidths={['md', 'auto']}
        grip={
          <button type="button" aria-label="Drag to reorder">
            <Icon name="grip-vertical" size="2xl" />
          </button>
        }
        actions={
          <button type="button" aria-label="Remove item">
            <Icon name="trash" size="2xl" />
          </button>
        }
      >
        <ParticipantField id="mode" label="Mode" />
        <ParticipantField id="speed" label="Speed" />
      </ArrayItemAnatomyGrid>,
    )

    const gripButton = document.querySelector('[data-array-item-anatomy-grip] button')
    const actionsButton = document.querySelector('[data-array-item-anatomy-actions] button')

    expect(gripButton).toBeTruthy()
    expect(actionsButton).toBeTruthy()

    stubRect(gripButton!, { top: 82, height: 24 })
    stubRect(actionsButton!, { top: 82, height: 24 })

    const probe = readAnatomyTrackProbe({
      controlFieldId: 'mode',
    })

    expect(probe.gripCenterY).toBe(94)
    expect(probe.actionsCenterY).toBe(94)
  })

  it('resolves control top from a registered field name', () => {
    render(
      <Field.Root id="spell-ability" anatomy rowParticipation width="full">
        <FieldLayout
          label={<Field.Label>Spellcasting ability</Field.Label>}
          control={
            <Input id="spell-ability" name="spellAbility" aria-label="Spellcasting ability" />
          }
        />
      </Field.Root>,
    )

    const control = document.querySelector('[data-field-control-region]') as HTMLElement
    control.getBoundingClientRect = () =>
      ({
        top: 120,
        height: 36,
        left: 0,
        width: 100,
        right: 100,
        bottom: 156,
        x: 0,
        y: 120,
        toJSON: () => ({}),
      }) as DOMRect

    expect(queryControlTopByFieldName('spellAbility')).toBe(120)
  })

  it('does not nest a second anatomy row grid inside the fields region', () => {
    render(
      <ArrayItemAnatomyGrid
        fieldWidths={['md', 'auto']}
        grip={
          <button type="button" aria-label="Drag to reorder">
            <Icon name="grip-vertical" size="2xl" />
          </button>
        }
        actions={
          <button type="button" aria-label="Remove item">
            <Icon name="trash" size="2xl" />
          </button>
        }
      >
        <ParticipantField id="mode" label="Mode" />
        <ParticipantField id="speed" label="Speed" />
      </ArrayItemAnatomyGrid>,
    )

    const grid = document.querySelector('[data-array-item-anatomy-grid]')
    expect(grid?.querySelector('[data-field-row-anatomy]')).toBeNull()
    expect(grid?.querySelector('.field-row-anatomy-grid')).toBeNull()
  })

  it('splits intrinsic spill for auto participants with below-label hints', () => {
    render(
      <ArrayItemAnatomyGrid
        fieldWidths={['auto', 'md']}
        actions={
          <button type="button" aria-label="Remove item">
            Remove
          </button>
        }
      >
        <Field.Root
          id="modes"
          width="auto"
          hint="Pick at least two modes."
          anatomy
          rowParticipation
        >
          <FieldLayout
            label={<Field.Label>Modes</Field.Label>}
            control={<Input aria-label="Modes" defaultValue="" />}
          />
        </Field.Root>
        <ParticipantField id="speed" label="Speed" />
      </ArrayItemAnatomyGrid>,
    )

    const labelRegion = document.querySelector('[data-field-label-region]')
    expect(labelRegion?.querySelector('[data-field-intrinsic-sizing]')).toBeTruthy()
    expect(labelRegion?.querySelector('[data-field-intrinsic-spill]')).toBeTruthy()
    expect(screen.getByText('Pick at least two modes.')).toHaveAttribute('id', 'modes-hint')
  })
})
