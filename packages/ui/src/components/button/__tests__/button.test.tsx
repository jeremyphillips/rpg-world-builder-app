import * as React from 'react'
import { Icon } from '../../icon/icon'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { Button } from '../button.client'
import { ButtonContractError } from '../button-contract.lib'
import { Spinner } from '../../spinner/spinner'

describe('Button', () => {
  it('rejects banned consumer className on mount', () => {
    expect(() => render(<Button variant="primary" className="h-auto px-0 text-primary" />)).toThrow(
      ButtonContractError,
    )
  })

  it('rejects banned consumer style on mount', () => {
    expect(() => render(<Button variant="primary" style={{ height: 32 }} />)).toThrow(
      ButtonContractError,
    )
  })

  it('rejects omitted variant on mount', () => {
    expect(() =>
      render(
        <Button {...({ variant: undefined } as unknown as React.ComponentProps<typeof Button>)}>
          Save
        </Button>,
      ),
    ).toThrow(ButtonContractError)
  })
  it('renders its children as an accessible button', () => {
    render(<Button variant="primary">Save world</Button>)
    expect(screen.getByRole('button', { name: 'Save world' })).toBeInTheDocument()
  })

  it('applies semantic appearance and size classes', () => {
    render(
      <Button variant="destructive" size="sm">
        Delete
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Delete' })
    expect(button).toHaveClass('ui-button--destructive')
    expect(button).toHaveClass('ui-button--sm')
  })

  it('applies xs size classes for chrome and icon-xs', () => {
    const { rerender } = render(
      <Button size="xs" variant="outline">
        Reset
      </Button>,
    )
    const xsButton = screen.getByRole('button', { name: 'Reset' })
    expect(xsButton).toHaveClass('ui-button--xs', 'ui-button--outline')

    rerender(
      <Button size="icon-xs" variant="ghost" aria-label="Remove">
        <span aria-hidden>×</span>
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Remove' })).toHaveClass('ui-button--icon-xs')
  })

  it('maps micro sizes to xs and icon-xs modifiers', () => {
    const { rerender } = render(
      <Button size="xs" variant="outline">
        Micro
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Micro' })).toHaveClass('ui-button--xs')

    rerender(
      <Button variant="primary" size="icon-xs" aria-label="Icon action">
        <span aria-hidden>+</span>
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Icon action' })).toHaveClass('ui-button--icon-xs')

    rerender(
      <Button variant="primary" size="icon-lg" aria-label="Large icon action">
        <span aria-hidden>+</span>
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Large icon action' })).toHaveClass(
      'ui-button--icon-lg',
    )
  })

  it('applies tier gap for leading icon, trailing icon, and spinner compositions', () => {
    const { rerender } = render(
      <Button size="xs" variant="outline">
        <Icon name="plus" size="owner" />
        Reset
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Reset' })).toHaveClass('ui-button--xs')

    rerender(
      <Button size="sm" variant="outline">
        Next
        <Icon name="arrow-right" size="owner" />
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Next' })).toHaveClass('ui-button--sm')

    rerender(
      <Button size="md" variant="primary" disabled>
        <Spinner size="sm" />
        <Icon name="plus" size="owner" />
        Saving
      </Button>,
    )
    expect(screen.getByRole('button', { name: /saving/i })).toHaveClass('ui-button--md')
  })

  it('attached variant fills a segment instead of using standalone button height', () => {
    render(
      <Button variant="attached" size="md">
        Generate
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Generate' })
    expect(button).toHaveClass(
      'ui-button--attached',
      'ui-button--md',
      'ui-field-group__segment--end',
    )
  })

  it('applies outline button appearance from semantic CSS', () => {
    render(<Button variant="outline">Cancel</Button>)
    const button = screen.getByRole('button', { name: 'Cancel' })
    expect(button).toHaveClass('ui-button--outline')
    expect(button).not.toHaveClass('border-interactive-outline')
    expect(button).not.toHaveClass('shadow-sm')
  })

  it('applies pressed ghost treatment when aria-pressed is true', () => {
    render(
      <Button variant="ghost" size="icon-md" aria-pressed aria-label="Bold">
        <span aria-hidden>B</span>
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Bold' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('applies expanded outline treatment when aria-expanded is true', () => {
    render(
      <Button variant="outline" aria-expanded>
        More filters
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'More filters' })
    expect(button).toHaveClass('ui-button--outline')
    expect(button).toHaveAttribute('aria-expanded', 'true')
  })

  it('applies text variant geometry and standalone neutral recipe', () => {
    render(<Button variant="text">Add relationship</Button>)
    const button = screen.getByRole('button', { name: 'Add relationship' })
    expect(button).toHaveClass('ui-button--text', 'ui-button--md')
    expect(button).not.toHaveClass(
      'text-action-standalone',
      'text-foreground',
      'ui-button--primary',
    )
  })

  it('applies xs text variant geometry', () => {
    render(
      <Button variant="text" size="xs">
        Compact text
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Compact text' })).toHaveClass(
      'ui-button--text',
      'ui-button--xs',
    )
  })

  it('applies accent tone on text variant when requested', () => {
    render(
      <Button variant="text" tone="accent">
        Choose class
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Choose class' })).toHaveClass(
      'ui-button--tone-accent',
    )
  })

  it('fires onClick when pressed', async () => {
    const onClick = vi.fn()
    render(
      <Button variant="primary" onClick={onClick}>
        Click
      </Button>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Click' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('does not fire onClick when disabled', async () => {
    const onClick = vi.fn()
    render(
      <Button variant="primary" disabled onClick={onClick}>
        Click
      </Button>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Click' }))
    expect(onClick).not.toHaveBeenCalled()
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(<Button variant="primary">Accessible</Button>)
    await expectNoAxeViolations(container)
  })
})
