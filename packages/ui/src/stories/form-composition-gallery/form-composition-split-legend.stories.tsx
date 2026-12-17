'use client'

import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ReactNode } from 'react'

import { Button } from '../../components/button/button.client'
import { Input } from '../../components/field/primitives/input/input.client'
import { Text } from '../../components/typography/text'

/**
 * D1 prototype (form anatomy recovery, Phase 0): native sr-only naming `<legend>` plus a sibling
 * visible heading box whose duplicated name text is `aria-hidden`. Accessibility-tree evidence
 * only — not a production component and not a geometry reference.
 */

type SplitLegendGroupProps = {
  id: string
  name?: string
  naming: 'visible' | 'srOnly' | 'anonymous'
  required?: boolean
  hint?: string
  error?: string
  action?: ReactNode
  children: ReactNode
}

function SplitLegendGroup({
  id,
  name,
  naming,
  required,
  hint,
  error,
  action,
  children,
}: SplitLegendGroupProps) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  return (
    <fieldset
      className="flex min-w-0 flex-col gap-4"
      aria-describedby={describedBy}
      aria-invalid={error ? true : undefined}
    >
      {naming !== 'anonymous' && name ? (
        <legend className="sr-only">
          {name}
          {required ? ' (required)' : null}
        </legend>
      ) : null}
      {naming === 'visible' || hint || action ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            {naming === 'visible' && name ? (
              <Text as="span" variant="label" aria-hidden="true">
                {name}
                {required ? ' *' : null}
              </Text>
            ) : null}
            {action}
          </div>
          {hint ? (
            <Text id={hintId} variant="supporting">
              {hint}
            </Text>
          ) : null}
        </div>
      ) : null}
      {children}
      {error ? (
        <Text id={errorId} variant="destructive">
          {error}
        </Text>
      ) : null}
    </fieldset>
  )
}

function NameField({ id, label }: { id: string; label: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-style-label">
        {label}
      </label>
      <Input id={id} />
    </div>
  )
}

function CollapsibleSplitLegendGroup() {
  const [open, setOpen] = useState(true)
  return (
    <fieldset className="flex min-w-0 flex-col gap-4" aria-describedby="d1-collapsible-hint">
      <legend className="sr-only">Lair</legend>
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="ghost"
          aria-expanded={open}
          aria-controls="d1-collapsible-body"
          onClick={() => setOpen((value) => !value)}
        >
          Lair
        </Button>
        <Text id="d1-collapsible-hint" variant="supporting">
          Regional effects and lair actions.
        </Text>
      </div>
      <div id="d1-collapsible-body" hidden={!open}>
        <NameField id="d1-collapsible-note" label="Lair note" />
      </div>
    </fieldset>
  )
}

const meta = {
  title: 'Internal/Forms/Composition/SplitLegendPrototype',
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

export const Cases: Story = {
  render: () => (
    <div className="flex max-w-xl flex-col gap-10">
      <SplitLegendGroup
        id="d1-static"
        name="Alternative movement"
        naming="visible"
        required
        hint="The creature has one of these movement modes, in addition to its regular speeds."
      >
        <NameField id="d1-static-modes" label="Available modes" />
      </SplitLegendGroup>
      <SplitLegendGroup
        id="d1-disclosed"
        name="Action replacement"
        naming="visible"
        hint="Replace attacks with one of the selected actions."
        error="Choose at least one action."
        action={
          <Button type="button" variant="ghost" size="sm" aria-label="Remove action replacement">
            Remove
          </Button>
        }
      >
        <NameField id="d1-disclosed-count" label="Attacks replaced" />
      </SplitLegendGroup>
      <CollapsibleSplitLegendGroup />
      <SplitLegendGroup
        id="d1-sr-only"
        name="Movement"
        naming="srOnly"
        action={
          <Button type="button" variant="outline" size="sm">
            Add movement
          </Button>
        }
      >
        <NameField id="d1-sr-only-mode" label="Mode" />
      </SplitLegendGroup>
      <SplitLegendGroup id="d1-anonymous" naming="anonymous">
        <NameField id="d1-anonymous-mode" label="Mode" />
      </SplitLegendGroup>
    </div>
  ),
}
