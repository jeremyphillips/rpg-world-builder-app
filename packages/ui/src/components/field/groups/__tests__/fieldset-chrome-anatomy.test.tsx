import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'

import { FieldLabelContent } from '../../anatomy/field-label-content'
import { FieldsetChromeAnatomy, FieldsetChromeFrame } from '../fieldset-chrome-anatomy'
import { TextField } from '../../text-field/text-field'

describe('FieldsetChromeFrame', () => {
  it('keeps legend as a direct fieldset child outside the chrome shell border', () => {
    const { container } = render(
      <FieldsetChromeFrame
        chrome={{ variant: 'container' }}
        errorId="scores-error"
        fieldsetProps={{ id: 'scores-fieldset' }}
      >
        <FieldsetChromeAnatomy
          hintId="scores-hint"
          legend={
            <legend id="scores-legend">
              <FieldLabelContent label="Ability scores" />
            </legend>
          }
        >
          <TextField id="score" label="Score" />
        </FieldsetChromeAnatomy>
      </FieldsetChromeFrame>,
    )

    const fieldset = container.querySelector('fieldset')
    const legend = fieldset?.querySelector(':scope > legend.sr-only')

    expect(fieldset).toContainElement(legend as HTMLElement)
    expect(fieldset?.parentElement).not.toBe(legend?.parentElement)
  })

  it('keeps below-label hint in the visible heading box outside the naming legend', () => {
    const { container } = render(
      <FieldsetChromeFrame
        errorId="scores-error"
        fieldsetProps={{ id: 'scores-fieldset', 'aria-describedby': 'scores-hint' }}
      >
        <FieldsetChromeAnatomy
          hint="Drag to reorder."
          hintId="scores-hint"
          legend={
            <legend id="scores-legend">
              <FieldLabelContent label="Ability scores" />
            </legend>
          }
        >
          <TextField id="score" label="Score" />
        </FieldsetChromeAnatomy>
      </FieldsetChromeFrame>,
    )

    const hint = screen.getByText('Drag to reorder.')
    const legend = container.querySelector('fieldset > legend.sr-only')
    const fieldset = legend?.closest('fieldset')
    expect(legend).not.toContainElement(hint)
    expect(hint).toHaveAttribute('id', 'scores-hint')
    expect(fieldset).toHaveAttribute('aria-describedby', 'scores-hint')
    expect(legend).toHaveClass('sr-only')
    expect(screen.getByRole('group', { name: 'Ability scores' })).toBeInTheDocument()
    expect(hint.closest('.ui-field-group__heading')).toBeTruthy()
  })

  it('keeps below-label hint visible when an error is present', () => {
    render(
      <FieldsetChromeFrame
        error="Add at least one ability."
        errorId="scores-error"
        fieldsetProps={{ id: 'scores-fieldset' }}
      >
        <FieldsetChromeAnatomy
          hint="Select up to 2 abilities."
          hintId="scores-hint"
          legend={
            <legend id="scores-legend">
              <FieldLabelContent label="Primary abilities" />
            </legend>
          }
        >
          <TextField id="score" label="Score" />
        </FieldsetChromeAnatomy>
      </FieldsetChromeFrame>,
    )

    expect(screen.getByText('Select up to 2 abilities.')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Add at least one ability.')
  })

  it('applies anatomy on the wrapper that owns fieldset and error', () => {
    const { container } = render(
      <FieldsetChromeFrame
        error="Add at least one ability."
        errorId="scores-error"
        fieldsetProps={{ id: 'scores-fieldset' }}
      >
        <FieldsetChromeAnatomy
          hintId="scores-hint"
          legend={
            <legend id="scores-legend">
              <FieldLabelContent label="Ability scores" />
            </legend>
          }
        >
          <TextField id="score" label="Score" />
        </FieldsetChromeAnatomy>
      </FieldsetChromeFrame>,
    )

    const fieldset = container.querySelector('fieldset')
    const error = screen.getByRole('alert')
    const shell = fieldset?.parentElement

    expect(shell).toContainElement(fieldset)
    expect(fieldset).toContainElement(error)
    expect(error.closest('[data-field-message-region]')).toHaveClass('ui-field__message')
    expect(fieldset).toHaveClass('ui-field-anatomy--md')
  })

  it('keeps sr-only legends out of the fieldset flex flow', () => {
    const { container } = render(
      <FieldsetChromeFrame errorId="movement-error" fieldsetProps={{ id: 'movement-fieldset' }}>
        <FieldsetChromeAnatomy
          hintId="movement-hint"
          legendNaming="srOnly"
          legend={
            <legend id="movement-legend" className="sr-only">
              <FieldLabelContent label="Movement" />
            </legend>
          }
        >
          <div data-testid="movement-row">row</div>
        </FieldsetChromeAnatomy>
      </FieldsetChromeFrame>,
    )

    const fieldset = container.querySelector('fieldset')
    const legend = screen.getByText('Movement').closest('legend')

    expect(legend).toHaveClass('sr-only')
    expect(legend).not.toHaveClass('contents')
    expect(fieldset?.querySelector(':scope > div.font-field-label')).toBeNull()
    expect(screen.getByTestId('movement-row')).toBeVisible()
  })

  it('renders below-control hints in the message region with compact top padding', () => {
    render(
      <FieldsetChromeFrame
        size="sm"
        hint="Pick one."
        hintPosition="below-control"
        hintId="scores-hint"
        errorId="scores-error"
        fieldsetProps={{ id: 'scores-fieldset' }}
      >
        <FieldsetChromeAnatomy
          size="sm"
          hintPosition="below-control"
          hint="Pick one."
          hintId="scores-hint"
          legend={
            <legend id="scores-legend">
              <FieldLabelContent label="Ability scores" />
            </legend>
          }
        >
          <div data-testid="chip-wrap">chips</div>
        </FieldsetChromeAnatomy>
      </FieldsetChromeFrame>,
    )

    const hint = screen.getByText('Pick one.')
    const messageRegion = hint.closest('[data-field-message-region]')
    expect(messageRegion).toBeTruthy()
    expect(messageRegion).toHaveClass('ui-field__message')
    expect(screen.getByTestId('chip-wrap').closest('fieldset')?.contains(hint)).toBe(true)
  })

  it('places the visible heading box before body content so fieldset gap applies to the cluster', () => {
    const { container } = render(
      <FieldsetChromeFrame errorId="scores-error" fieldsetProps={{ id: 'scores-fieldset' }}>
        <FieldsetChromeAnatomy
          hintId="scores-hint"
          legend={
            <legend id="scores-legend">
              <FieldLabelContent label="Hit die" />
            </legend>
          }
        >
          <div data-testid="chip-wrap">chips</div>
        </FieldsetChromeAnatomy>
      </FieldsetChromeFrame>,
    )

    const fieldset = container.querySelector('fieldset')
    const chipWrap = screen.getByTestId('chip-wrap')
    const headingBox = fieldset?.querySelector(':scope > .ui-field-group__heading')

    expect(headingBox).toBeTruthy()
    expect(headingBox?.nextElementSibling).toBe(chipWrap)
    expect(fieldset?.querySelector(':scope > legend.sr-only')).toBeTruthy()
  })
})
