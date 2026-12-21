import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { overlayArrowPath } from '../popover-content.variants'
import { Button } from '../../button/button.client'
import { Checkbox } from '../../choice/checkbox.client'
import {
  InfoTooltip,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../tooltip.client'

describe('InfoTooltip', () => {
  it('renders a focusable button with the required accessible name', () => {
    render(<InfoTooltip aria-label="About alignment">A moral compass.</InfoTooltip>)
    const trigger = screen.getByRole('button', { name: 'About alignment' })
    expect(trigger).toBeInTheDocument()
    expect(trigger).toHaveClass('cursor-pointer')
  })

  it('reveals the tooltip content on keyboard focus', async () => {
    const user = userEvent.setup()
    render(<InfoTooltip aria-label="About alignment">A moral compass.</InfoTooltip>)
    await user.tab()
    expect(await screen.findByRole('tooltip')).toHaveTextContent('A moral compass.')
  })

  it('uses pointer cursor on interactive triggers', () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger interactive asChild>
            <span data-testid="interactive-trigger">
              <Button variant="outline">Action</Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>Details</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    )

    // Cursor utility stays on the asChild host; Button owns pointer via ui-button CSS.
    expect(screen.getByTestId('interactive-trigger')).toHaveClass('cursor-pointer')
    expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument()
  })
})

describe('TooltipContent arrow', () => {
  it('renders overlay arrow on focus when arrow is enabled', async () => {
    const user = userEvent.setup()
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger interactive asChild>
            <span>
              <Button variant="outline">Equip</Button>
            </span>
          </TooltipTrigger>
          <TooltipContent arrow>Unequip</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    )
    await user.tab()
    const tooltip = await screen.findByRole('tooltip')
    expect(tooltip).toHaveTextContent('Unequip')
    expect(document.body.querySelector('.ui-popover-content--with-arrow')).not.toBeNull()
    const arrow = document.body.querySelector('.ui-overlay-arrow path')
    expect(arrow).toHaveAttribute('d', overlayArrowPath)
  })

  it('keeps checkbox data-state when the trigger wraps a span', () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span data-testid="tooltip-wrap">
              <Checkbox appearance="circle" aria-label="Equipped item" defaultChecked />
            </span>
          </TooltipTrigger>
          <TooltipContent arrow>Unequip</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    )

    expect(screen.getByLabelText('Equipped item')).toHaveAttribute('data-state', 'checked')
  })
})

describe('TooltipTrigger', () => {
  it('uses default cursor on passive triggers', () => {
    render(
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span data-testid="passive-trigger">Status</span>
          </TooltipTrigger>
          <TooltipContent>Details</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    )

    expect(screen.getByTestId('passive-trigger')).toHaveClass('cursor-default')
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(
      <InfoTooltip aria-label="About alignment">A moral compass.</InfoTooltip>,
    )
    await expectNoAxeViolations(container)
  })
})
