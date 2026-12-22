import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  abilityValidationMessages,
  formatFieldMessage,
  fieldValidationMessages,
} from '@rpg/contracts'
import { describe, expect, it, vi } from 'vitest'

import { AbilityScoreNumeric } from './ability-score-numeric'

describe('AbilityScoreNumeric', () => {
  it('does not call onCommit on mount', () => {
    const onCommit = vi.fn()
    render(<AbilityScoreNumeric ability="str" value={10} min={1} max={30} onCommit={onCommit} />)
    expect(onCommit).not.toHaveBeenCalled()
  })

  it('keeps the editing input digit-sized inside a relative score row', async () => {
    const user = userEvent.setup()
    render(<AbilityScoreNumeric ability="str" value={10} min={1} max={30} onCommit={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Strength score' }))
    const input = screen.getByRole('textbox', { name: 'Strength score' })

    expect(input).toHaveStyle({ width: '2ch' })
    expect(input.className).toContain('relative')
    expect(input.className).not.toContain('shrink-0')
    expect(input.parentElement).toHaveClass('relative')
  })

  it('commits an in-range integer on Enter', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<AbilityScoreNumeric ability="str" value={10} min={1} max={30} onCommit={onCommit} />)

    await user.click(screen.getByRole('button', { name: 'Strength score' }))
    const input = screen.getByRole('textbox', { name: 'Strength score' })
    await user.clear(input)
    await user.type(input, '12')
    await user.keyboard('{Enter}')

    expect(onCommit).toHaveBeenCalledWith(12)
  })

  it('calls onCommit exactly once when Enter blurs the field', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<AbilityScoreNumeric ability="str" value={10} min={1} max={30} onCommit={onCommit} />)

    await user.click(screen.getByRole('button', { name: 'Strength score' }))
    const input = screen.getByRole('textbox', { name: 'Strength score' })
    await user.clear(input)
    await user.type(input, '12')
    await user.keyboard('{Enter}')

    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(onCommit).toHaveBeenCalledWith(12)
  })

  it('reverts on Escape without onCommit', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<AbilityScoreNumeric ability="str" value={10} min={1} max={30} onCommit={onCommit} />)

    await user.click(screen.getByRole('button', { name: 'Strength score' }))
    const input = screen.getByRole('textbox', { name: 'Strength score' })
    await user.clear(input)
    await user.type(input, '12')
    await user.keyboard('{Escape}')

    expect(onCommit).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Strength score' })).toHaveTextContent('10')
  })

  it('rejects a blank draft with required copy when not clearable on blur', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<AbilityScoreNumeric ability="str" value={10} min={1} max={30} onCommit={onCommit} />)

    await user.click(screen.getByRole('button', { name: 'Strength score' }))
    const input = screen.getByRole('textbox', { name: 'Strength score' })
    await user.clear(input)
    await user.tab()

    expect(onCommit).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Strength score' })).toHaveTextContent('')
    expect(
      screen.getByText(
        formatFieldMessage(fieldValidationMessages.requiredText({ label: 'Strength score' })),
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Strength score' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('commits null when clearable and the field is emptied on blur', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(
      <AbilityScoreNumeric
        ability="str"
        value={10}
        min={1}
        max={20}
        clearable
        onCommit={onCommit}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Strength score' }))
    const input = screen.getByRole('textbox', { name: 'Strength score' })
    await user.clear(input)
    await user.tab()

    expect(onCommit).toHaveBeenCalledWith(null)
  })

  it('keeps a non-integer draft visible with feedback on blur', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<AbilityScoreNumeric ability="str" value={10} min={1} max={30} onCommit={onCommit} />)

    await user.click(screen.getByRole('button', { name: 'Strength score' }))
    const input = screen.getByRole('textbox', { name: 'Strength score' })
    await user.clear(input)
    await user.type(input, '10.5')
    await user.tab()

    expect(onCommit).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Strength score' })).toHaveTextContent('10.5')
    expect(
      screen.getByText(
        formatFieldMessage(fieldValidationMessages.integer({ label: 'Strength score' })),
      ),
    ).toBeInTheDocument()
  })

  it('keeps an out-of-range draft visible with feedback on blur', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<AbilityScoreNumeric ability="str" value={10} min={1} max={30} onCommit={onCommit} />)

    await user.click(screen.getByRole('button', { name: 'Strength score' }))
    const input = screen.getByRole('textbox', { name: 'Strength score' })
    await user.clear(input)
    await user.type(input, '9999')
    await user.tab()

    expect(onCommit).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Strength score' })).toHaveTextContent('9999')
    expect(
      screen.getByText(
        formatFieldMessage(abilityValidationMessages.scoreOutOfRange({ min: 1, max: 30 })),
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Strength score' })).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('clears the error and commits after a valid correction', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<AbilityScoreNumeric ability="str" value={10} min={1} max={30} onCommit={onCommit} />)

    await user.click(screen.getByRole('button', { name: 'Strength score' }))
    const input = screen.getByRole('textbox', { name: 'Strength score' })
    await user.clear(input)
    await user.type(input, '9999')
    await user.tab()

    await user.click(screen.getByRole('button', { name: 'Strength score' }))
    const corrected = screen.getByRole('textbox', { name: 'Strength score' })
    await user.clear(corrected)
    await user.type(corrected, '14')
    await user.tab()

    expect(onCommit).toHaveBeenCalledWith(14)
    expect(
      screen.queryByText(
        formatFieldMessage(abilityValidationMessages.scoreOutOfRange({ min: 1, max: 30 })),
      ),
    ).not.toBeInTheDocument()
  })

  it('retains the committed modifier while a draft is rejected', async () => {
    const user = userEvent.setup()
    render(<AbilityScoreNumeric ability="str" value={10} min={1} max={30} onCommit={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Strength score' }))
    const input = screen.getByRole('textbox', { name: 'Strength score' })
    await user.clear(input)
    await user.type(input, '9999')
    await user.tab()

    expect(screen.getByText('+0')).toBeInTheDocument()
  })

  it('steps an out-of-range value toward the max without disabling decrease', async () => {
    const user = userEvent.setup()
    const onCommit = vi.fn()
    render(<AbilityScoreNumeric ability="str" value={35} min={1} max={30} onCommit={onCommit} />)

    await user.click(screen.getByRole('button', { name: 'Decrease Strength score' }))
    expect(onCommit).toHaveBeenCalledWith(34)
  })

  it('updates the displayed value when the prop changes while blurred', async () => {
    const { rerender } = render(
      <AbilityScoreNumeric ability="str" value={10} min={1} max={30} onCommit={vi.fn()} />,
    )

    rerender(<AbilityScoreNumeric ability="str" value={12} min={1} max={30} onCommit={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Strength score' })).toHaveTextContent('12')
  })

  it('keeps the editing draft when the prop changes while focused', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <AbilityScoreNumeric ability="str" value={10} min={1} max={30} onCommit={vi.fn()} />,
    )

    await user.click(screen.getByRole('button', { name: 'Strength score' }))
    const input = screen.getByRole('textbox', { name: 'Strength score' })
    fireEvent.change(input, { target: { value: '15' } })

    rerender(<AbilityScoreNumeric ability="str" value={12} min={1} max={30} onCommit={vi.fn()} />)
    expect(input).toHaveValue('15')
  })
})
