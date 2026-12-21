import { describe, expect, it, vi } from 'vitest'
import * as React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { FormSectionProvider } from '../../../../../form/context/form-section.context'
import { NumberStepper } from '../number-stepper.client'

function Harness({ initial = 3, max = 10 }: { initial?: number; max?: number }) {
  const [value, setValue] = React.useState(initial)
  return <NumberStepper aria-label="Quantity" value={value} min={1} max={max} onChange={setValue} />
}

describe('NumberStepper', () => {
  it('renders minus, input, and plus controls', () => {
    render(<Harness />)
    expect(screen.getByLabelText('Quantity')).toBeInTheDocument()
    expect(screen.getByLabelText('Decrease Quantity')).toBeInTheDocument()
    expect(screen.getByLabelText('Increase Quantity')).toBeInTheDocument()
  })

  it('seeds an empty increment from emptySeed and otherwise from min', async () => {
    function Seeded() {
      const [value, setValue] = React.useState<number | undefined>(undefined)
      return (
        <NumberStepper
          aria-label="Base AC"
          unbound={value === undefined}
          value={value ?? 0}
          min={-5}
          max={10}
          emptySeed={10}
          onChange={setValue}
        />
      )
    }

    const seeded = render(<Seeded />)
    expect(screen.getByRole('button', { name: 'Decrease Base AC' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Increase Base AC' }))
    expect(screen.getByLabelText('Base AC')).toHaveValue(10)
    seeded.unmount()

    function DefaultSeed() {
      const [value, setValue] = React.useState<number | undefined>(undefined)
      return (
        <NumberStepper
          aria-label="Count"
          unbound={value === undefined}
          value={value ?? 0}
          min={-5}
          max={10}
          onChange={setValue}
        />
      )
    }

    render(<DefaultSeed />)
    await userEvent.click(screen.getByRole('button', { name: 'Increase Count' }))
    expect(screen.getByLabelText('Count')).toHaveValue(-5)
  })

  it('increments and decrements via side buttons', async () => {
    render(<Harness initial={5} />)

    await userEvent.click(screen.getByLabelText('Increase Quantity'))
    expect(screen.getByLabelText('Quantity')).toHaveValue(6)

    await userEvent.click(screen.getByLabelText('Decrease Quantity'))
    expect(screen.getByLabelText('Quantity')).toHaveValue(5)
  })

  it('disables increment at max', () => {
    render(<Harness initial={10} max={10} />)
    expect(screen.getByLabelText('Increase Quantity')).toBeDisabled()
    expect(screen.getByLabelText('Decrease Quantity')).not.toBeDisabled()
  })

  it('renders a visual plus prefix while the input keeps the plain magnitude', () => {
    const { container } = render(
      <NumberStepper
        aria-label="Quantity"
        value={2}
        signDisplay="positive-prefix"
        min={1}
        max={20}
        onChange={() => undefined}
      />,
    )

    const input = screen.getByLabelText('Quantity')
    expect(input).toHaveAttribute('type', 'text')
    expect(input).toHaveValue('2')
    expect(input).toHaveAttribute('aria-valuetext', '+2')
    expect(screen.getByText('+')).toBeInTheDocument()
    expect(input).not.toHaveClass('w-[36px]')
    expect(container.firstElementChild).toHaveClass('w-[calc(48px+4rem)]')
  })

  it('renders signed-prefix with dynamic sign and magnitude without duplicating plus', () => {
    render(
      <NumberStepper
        aria-label="Modifier"
        signDisplay="signed-prefix"
        value={-1}
        min={-10}
        max={10}
        onChange={() => undefined}
      />,
    )

    const input = screen.getByLabelText('Modifier')
    expect(input).toHaveAttribute('type', 'text')
    expect(input).toHaveValue('1')
    expect(input).toHaveAttribute('aria-valuetext', '-1')
    expect(screen.getByText('−')).toBeInTheDocument()
    expect(screen.queryByText('+')).not.toBeInTheDocument()
  })

  it('steps signed values through zero and updates prefix sign', async () => {
    const user = userEvent.setup()
    function SignedHarness() {
      const [value, setValue] = React.useState(0)
      return (
        <NumberStepper
          aria-label="Modifier"
          signDisplay="signed-prefix"
          value={value}
          min={-10}
          max={10}
          onChange={setValue}
        />
      )
    }

    render(<SignedHarness />)
    const input = screen.getByLabelText('Modifier')

    await user.click(screen.getByLabelText('Decrease Modifier'))
    expect(input).toHaveAttribute('aria-valuetext', '-1')
    expect(screen.getByText('−')).toBeInTheDocument()

    await user.click(screen.getByLabelText('Increase Modifier'))
    expect(input).toHaveAttribute('aria-valuetext', '+0')
    expect(screen.getByText('+')).toBeInTheDocument()
  })

  it('renders the current value with foreground text in the digit slot', () => {
    render(<Harness initial={12} />)
    const input = screen.getByLabelText('Quantity')
    expect(input).toHaveValue(12)
    expect(input).toHaveClass('ui-number-stepper__value')
    expect(input).toHaveClass('w-[36px]')
    expect(input).not.toHaveClass('ui-border--subtle')
    expect(input).not.toHaveClass('ui-field-control')
  })

  it('uses the field perimeter on the shell and keeps segment separators inside', () => {
    const { container } = render(<Harness />)
    const root = container.firstElementChild
    expect(root).toHaveClass('ui-number-stepper', 'ui-number-stepper--bordered')
    expect(root).not.toHaveClass('border-input')
    expect(root).not.toHaveClass('ui-border--default')
    expect(root).not.toHaveClass('ui-border--subtle')
  })

  it('puts invalid and disabled field state on the shell', () => {
    const { container, rerender } = render(
      <NumberStepper
        aria-label="Quantity"
        aria-invalid="true"
        value={2}
        onChange={() => undefined}
      />,
    )
    const root = container.firstElementChild
    const input = screen.getByLabelText('Quantity')
    expect(root).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-invalid', 'true')

    rerender(<NumberStepper aria-label="Quantity" disabled value={2} onChange={() => undefined} />)
    expect(screen.getByLabelText('Quantity')).toBeDisabled()
    expect(container.firstElementChild).toHaveClass('ui-number-stepper--bordered')
  })

  it('defaults to md height outside form context', () => {
    const { container } = render(<Harness />)
    expect(container.firstElementChild).toHaveClass('ui-number-stepper--md')
  })

  it('defaults to md height under compact form density without a field root', () => {
    // usePrimitiveControlSize reads Field.Root only, not form section density.
    const { container } = render(
      <FormSectionProvider density="compact">
        <Harness />
      </FormSectionProvider>,
    )
    expect(container.firstElementChild).toHaveClass('ui-number-stepper--md')
  })

  it('keeps xs when explicitly requested', () => {
    const { container } = render(
      <FormSectionProvider density="compact">
        <NumberStepper
          aria-label="Quantity"
          size="xs"
          value={2}
          min={0}
          max={8}
          onChange={() => undefined}
        />
      </FormSectionProvider>,
    )
    expect(container.firstElementChild).toHaveClass('ui-number-stepper--xs')
  })

  it('uses semantic stepper button appearance modifiers', () => {
    render(<Harness />)

    const decreaseButton = screen.getByLabelText('Decrease Quantity')
    expect(decreaseButton).toHaveClass('ui-number-stepper__button')
    expect(decreaseButton).not.toHaveClass('ui-number-stepper__button--appearance-default')
    expect(decreaseButton).not.toHaveClass('ui-compact-control')
  })

  it('does not focus the value input when the stepper is disabled', async () => {
    const user = userEvent.setup()

    render(<NumberStepper aria-label="Quantity" value={3} disabled onChange={vi.fn()} />)

    const input = screen.getByLabelText('Quantity')
    expect(input).toBeDisabled()

    await user.click(input)
    expect(input).not.toHaveFocus()
  })

  it('does not focus the value input when both step buttons are disabled', async () => {
    const user = userEvent.setup()

    render(<NumberStepper aria-label="Quantity" value={3} min={3} max={3} onChange={vi.fn()} />)

    const input = screen.getByLabelText('Quantity')
    expect(input).toBeDisabled()
    expect(input).toHaveAttribute('readonly')

    await user.click(input)
    expect(input).not.toHaveFocus()
  })

  it('styles the full stepper as sunken when both step buttons are disabled', () => {
    const { container } = render(
      <NumberStepper aria-label="Quantity" value={3} min={3} max={3} onChange={() => undefined} />,
    )

    expect(container.firstElementChild).toHaveClass('ui-number-stepper--locked')
    expect(screen.getByLabelText('Quantity')).toHaveClass('ui-number-stepper__value--locked')
    expect(screen.getByLabelText('Decrease Quantity')).toBeDisabled()
    expect(screen.getByLabelText('Increase Quantity')).toBeDisabled()
  })

  describe('minAction', () => {
    it('disables the left control at min in default mode', () => {
      render(<Harness initial={1} />)
      expect(screen.getByLabelText('Decrease Quantity')).toBeDisabled()
    })

    it('decrements above min in remove mode', async () => {
      const user = userEvent.setup()

      function Controlled() {
        const [value, setValue] = React.useState(2)
        return (
          <NumberStepper
            aria-label="Quantity"
            value={value}
            min={1}
            max={5}
            minAction={{
              mode: 'remove',
              removeAriaLabel: 'Remove item',
              onRemove: vi.fn(),
            }}
            onChange={setValue}
          />
        )
      }

      render(<Controlled />)
      await user.click(screen.getByLabelText('Decrease Quantity'))
      expect(screen.getByLabelText('Quantity')).toHaveValue(1)
    })

    it('calls onRemove at min in remove mode without changing value', async () => {
      const user = userEvent.setup()
      const onRemove = vi.fn()

      render(
        <NumberStepper
          aria-label="Quantity"
          value={1}
          min={1}
          max={5}
          minAction={{
            mode: 'remove',
            removeAriaLabel: 'Remove item',
            onRemove,
          }}
          onChange={vi.fn()}
        />,
      )

      expect(screen.getByLabelText('Remove item')).toBeEnabled()
      await user.click(screen.getByLabelText('Remove item'))
      expect(onRemove).toHaveBeenCalledTimes(1)
    })

    it('allows removal when min equals max', async () => {
      const user = userEvent.setup()
      const onRemove = vi.fn()

      render(
        <NumberStepper
          aria-label="Quantity"
          value={1}
          min={1}
          max={1}
          minAction={{
            mode: 'remove',
            removeAriaLabel: 'Remove item',
            onRemove,
          }}
          onChange={vi.fn()}
        />,
      )

      const removeButton = screen.getByLabelText('Remove item')
      expect(removeButton).toBeEnabled()
      expect(removeButton).toHaveClass('ui-number-stepper__button--remove')
      expect(screen.getByLabelText('Increase Quantity')).toBeDisabled()
      await user.click(removeButton)
      expect(onRemove).toHaveBeenCalledTimes(1)
    })

    it('disables remove at min when the whole stepper is disabled', () => {
      render(
        <NumberStepper
          aria-label="Quantity"
          value={1}
          min={1}
          max={5}
          disabled
          minAction={{
            mode: 'remove',
            removeAriaLabel: 'Remove item',
            onRemove: vi.fn(),
          }}
          onChange={vi.fn()}
        />,
      )

      expect(screen.getByLabelText('Remove item')).toBeDisabled()
    })

    it('keeps the same left button node when switching from decrement to remove', async () => {
      const user = userEvent.setup()

      function Controlled() {
        const [value, setValue] = React.useState(2)
        return (
          <NumberStepper
            aria-label="Quantity"
            value={value}
            min={1}
            max={5}
            minAction={{
              mode: 'remove',
              removeAriaLabel: 'Remove item',
              onRemove: vi.fn(),
            }}
            onChange={setValue}
          />
        )
      }

      render(<Controlled />)
      const leftButton = screen.getByLabelText('Decrease Quantity')
      await user.click(leftButton)
      expect(screen.getByLabelText('Remove item')).toBe(leftButton)
    })
  })

  it('omits border classes when borderless', () => {
    const { container } = render(
      <NumberStepper aria-label="Quantity" value={3} bordered={false} onChange={() => undefined} />,
    )
    const root = container.firstElementChild
    expect(root).not.toHaveClass('border')
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(<Harness />)
    await expectNoAxeViolations(container)
  })
})
