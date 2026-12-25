import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FormProvider, useForm } from 'react-hook-form'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { FieldPresenceProvider } from '../../../../form/renderers/presence/field-presence-context.client'
import type { FieldPresenceFrame } from '../../../../form/renderers/presence/field-presence.types'
import { FormField } from '../form-field'

describe('FormField', () => {
  it('hoists container chrome outside the anatomy field root', () => {
    const { container } = render(
      <FormField id="note" label="Note" chrome={{ variant: 'container' }}>
        <input id="note" />
      </FormField>,
    )
    const fieldRoot = container.querySelector('[data-field-anatomy]')
    const chromeShell = fieldRoot?.parentElement
    expect(fieldRoot).toBeTruthy()
    expect(chromeShell?.className).toMatch(/bg-field-container|rounded/)
    expect(fieldRoot?.parentElement).toBe(chromeShell)
    expect(fieldRoot?.querySelector('[data-field-label-region]')).toBeTruthy()
    expect(fieldRoot?.children[0]).toHaveAttribute('data-field-label-region')
  })

  it('links the label to its control via htmlFor/id', () => {
    render(
      <FormField id="name" label="Name">
        <input id="name" />
      </FormField>,
    )
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
  })

  it('shows the hint when there is no error', () => {
    render(
      <FormField id="name" label="Name" hint="Your display name.">
        <input id="name" />
      </FormField>,
    )
    expect(screen.getByText('Your display name.')).toBeInTheDocument()
  })

  it('renders the hint below the label by default', () => {
    render(
      <FormField id="name" label="Name" hint="Your display name.">
        <input id="name" data-testid="control" />
      </FormField>,
    )
    const label = screen.getByText('Name')
    const hint = screen.getByText('Your display name.')
    const control = screen.getByTestId('control')
    expect(label.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(hint.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('renders the hint below the control when hintPosition is below-control', () => {
    render(
      <FormField id="name" label="Name" hint="Your display name." hintPosition="below-control">
        <input id="name" data-testid="control" />
      </FormField>,
    )
    const hint = screen.getByText('Your display name.')
    const control = screen.getByTestId('control')
    expect(control.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('always paints an interactive participation band on settings layout', () => {
    render(
      <FormField id="score" label="Minimum ability score" labelPosition="settings">
        <input id="score" data-testid="control" />
      </FormField>,
    )
    expect(
      screen.getByTestId('control').closest('[data-field-region-participation="interactive"]'),
    ).toBeTruthy()
  })

  it('links settings summary recommendations through aria-describedby', () => {
    render(
      <FormField
        id="sizes"
        label="Sizes"
        labelPosition="settings"
        recommendation={{
          kind: 'summary',
          text: 'Recommended for Humanoid — Small or Medium',
        }}
      >
        <input id="sizes" data-testid="control" />
      </FormField>,
    )

    const control = screen.getByTestId('control')
    const summary = screen.getByText('Recommended for Humanoid — Small or Medium')

    expect(summary).toHaveAttribute('id', 'sizes-recommendation')
    expect(control.getAttribute('aria-describedby')).toContain('sizes-recommendation')
  })

  it('links column summary recommendations through aria-describedby', () => {
    render(
      <FormField
        id="alignment"
        label="Alignment"
        recommendation={{
          kind: 'summary',
          text: 'Recommended for Undead — Lawful Evil or Neutral Evil',
        }}
      >
        <input id="alignment" data-testid="control" />
      </FormField>,
    )

    const control = screen.getByTestId('control')
    const summary = screen.getByText('Recommended for Undead — Lawful Evil or Neutral Evil')

    expect(summary).toHaveAttribute('id', 'alignment-recommendation')
    expect(control.getAttribute('aria-describedby')).toContain('alignment-recommendation')
  })

  it('renders label and hint in the left column when labelPosition is settings', () => {
    render(
      <FormField
        id="score"
        label="Minimum ability score"
        hint="Applied to every primary ability."
        labelPosition="settings"
        required
      >
        <input id="score" data-testid="control" />
      </FormField>,
    )
    const row = screen.getByTestId('control').closest('.grid')
    expect(row).toHaveClass('sm:grid-cols-[minmax(0,1fr)_auto]')
    const label = screen.getByText('Minimum ability score')
    const hint = screen.getByText('Applied to every primary ability.')
    expect(label.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(
      hint.compareDocumentPosition(screen.getByTestId('control')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  itAxe('has no axe accessibility violations with settings layout', async () => {
    const { container } = render(
      <FormField
        id="score"
        label="Minimum ability score"
        hint="Applied to every primary ability."
        labelPosition="settings"
      >
        <input id="score" />
      </FormField>,
    )
    await expectNoAxeViolations(container)
  })

  it('keeps below-label hint visible when an error is present', () => {
    render(
      <FormField id="name" label="Name" hint="Your display name." error="Name is required.">
        <input id="name" />
      </FormField>,
    )
    expect(screen.getByText('Name is required.')).toBeInTheDocument()
    expect(screen.getByText('Your display name.')).toBeInTheDocument()
  })

  it('replaces below-control supporting text with the error', () => {
    render(
      <FormField
        id="name"
        label="Name"
        hint="Your display name."
        hintPosition="below-control"
        error="Name is required."
      >
        <input id="name" />
      </FormField>,
    )
    expect(screen.getByText('Name is required.')).toBeInTheDocument()
    expect(screen.queryByText('Your display name.')).not.toBeInTheDocument()
  })

  it('wraps label, hint, and control in panel chrome when configured', () => {
    render(
      <FormField id="name" label="Name" hint="Your display name." chrome={{ variant: 'panel' }}>
        <input id="name" data-testid="control" />
      </FormField>,
    )
    const control = screen.getByTestId('control')
    const chromeShell = control.closest('.rounded-md.border.bg-surface-subtle')
    expect(chromeShell).toBeTruthy()
    expect(chromeShell?.contains(screen.getByText('Name'))).toBe(true)
    expect(chromeShell?.contains(screen.getByText('Your display name.'))).toBe(true)
  })

  it('wraps the settings row in panel chrome when configured', () => {
    render(
      <FormField
        id="score"
        label="Minimum ability score"
        hint="Applied to every primary ability."
        labelPosition="settings"
        chrome={{ variant: 'panel' }}
      >
        <input id="score" data-testid="control" />
      </FormField>,
    )
    const chromeShell = screen
      .getByTestId('control')
      .closest('.rounded-md.border.bg-surface-subtle')
    expect(chromeShell).toBeTruthy()
    expect(chromeShell?.contains(screen.getByText('Minimum ability score'))).toBe(true)
    expect(chromeShell?.contains(screen.getByText('Applied to every primary ability.'))).toBe(true)
  })

  it('renders exactly one required marker when required', () => {
    render(
      <FormField id="name" label="Name" required>
        <input id="name" data-testid="control" />
      </FormField>,
    )
    expect(screen.getAllByText('*')).toHaveLength(1)
    expect(screen.getByTestId('control')).toHaveAttribute('required')
  })

  it('keeps a below-control hint when an sr-only settings label collapses', () => {
    render(
      <FormField
        id="title"
        label="Title"
        labelVisibility="srOnly"
        labelPosition="settings"
        hint="Shown beside the control."
        hintPosition="below-control"
      >
        <input id="title" />
      </FormField>,
    )
    expect(screen.getByText('Shown beside the control.')).toBeInTheDocument()
    expect(screen.getByLabelText('Title')).toBeInTheDocument()
    expect(document.body.innerHTML).not.toContain('sm:grid-cols-[minmax(0,1fr)_auto]')
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <FormField id="name" label="Name">
        <input id="name" />
      </FormField>,
    )
    await expectNoAxeViolations(container)
  })
})

function presenceFrame(open: boolean, labeled: boolean): FieldPresenceFrame {
  return {
    commands: {
      isPopulated: open,
      requestAdd: () => undefined,
      requestRemove: () => undefined,
    },
    chrome: {
      intent: 'add',
      addLabel: 'Add score',
      removeLabel: 'Remove score',
      addAccessibleName: 'Add score',
      removeAccessibleName: 'Remove score',
      expandWhenPopulated: true,
      labeled,
      addDisabled: false,
      hideCollapsedAdd: false,
    },
  }
}

function PresenceFormField({
  frame,
  labelPosition,
}: {
  frame: FieldPresenceFrame
  labelPosition: 'settings' | 'inline'
}) {
  const form = useForm()
  return (
    <FormProvider {...form}>
      <FieldPresenceProvider value={frame}>
        <FormField
          id="score"
          label="Minimum ability score"
          hint="Applied to every primary ability."
          error="Score is required."
          labelPosition={labelPosition}
        >
          <input data-testid="control" />
        </FormField>
      </FieldPresenceProvider>
    </FormProvider>
  )
}

describe('FormField presence control wrap', () => {
  it('does not give a collapsed settings add affordance the field control id', () => {
    render(<PresenceFormField frame={presenceFrame(false, false)} labelPosition="settings" />)
    const add = screen.getByRole('button', { name: 'Add score' })
    expect(add).not.toHaveAttribute('id', 'score')
    expect(add).not.toHaveAttribute('aria-describedby')
    expect(screen.queryByTestId('control')).not.toBeInTheDocument()
  })

  it('does not wrap a null control when a labeled settings field is collapsed', () => {
    render(<PresenceFormField frame={presenceFrame(false, true)} labelPosition="settings" />)
    const add = screen.getByRole('button', { name: 'Add score' })
    expect(add).not.toHaveAttribute('id', 'score')
    expect(add).not.toHaveAttribute('aria-describedby')
    expect(screen.queryByTestId('control')).not.toBeInTheDocument()
  })

  it('does not give a collapsed inline add affordance the field control id', () => {
    render(<PresenceFormField frame={presenceFrame(false, false)} labelPosition="inline" />)
    const add = screen.getByRole('button', { name: 'Add score' })
    expect(add).not.toHaveAttribute('id', 'score')
    expect(add).not.toHaveAttribute('aria-describedby')
    expect(screen.queryByTestId('control')).not.toBeInTheDocument()
  })

  it('paints an interactive participation band on active inline layout', () => {
    render(<PresenceFormField frame={presenceFrame(true, false)} labelPosition="inline" />)
    expect(
      screen.getByTestId('control').closest('[data-field-region-participation="interactive"]'),
    ).toBeTruthy()
  })

  it('still wires an open settings control through Field.Control', () => {
    render(<PresenceFormField frame={presenceFrame(true, false)} labelPosition="settings" />)
    const control = screen.getByTestId('control')
    expect(control).toHaveAttribute('id', 'score')
    expect(control.getAttribute('aria-describedby')).toContain('score-error')
  })
})
