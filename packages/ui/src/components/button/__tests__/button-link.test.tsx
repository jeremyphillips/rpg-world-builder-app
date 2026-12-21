import * as React from 'react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { ButtonLink } from '../button-link'
import { ButtonContractError } from '../button-contract.lib'

describe('ButtonLink', () => {
  it('rejects banned consumer className on mount', () => {
    expect(() =>
      render(
        <ButtonLink variant="primary" className="h-7 px-2" link={<a href="/dest" />}>
          Continue
        </ButtonLink>,
      ),
    ).toThrow(ButtonContractError)
  })

  it('rejects omitted variant on mount', () => {
    expect(() =>
      render(
        <ButtonLink
          {...({ variant: undefined } as unknown as React.ComponentProps<typeof ButtonLink>)}
          link={<a href="/dest" />}
        >
          Continue
        </ButtonLink>,
      ),
    ).toThrow(ButtonContractError)
  })
  it('renders as a link with button chrome and children', () => {
    render(
      <ButtonLink link={<a href="/dest" />} variant="outline" size="sm">
        Continue
      </ButtonLink>,
    )
    const link = screen.getByRole('link', { name: 'Continue' })
    expect(link).toHaveAttribute('href', '/dest')
    expect(link).toHaveClass('ui-button')
    expect(link).toHaveClass('ui-button--outline')
    expect(link).toHaveClass('ui-button--sm')
  })

  it('merges link className and preserves navigation props', async () => {
    const onClick = vi.fn()
    render(
      <ButtonLink
        variant="primary"
        link={<a href="/x" className="mt-1" onClick={onClick} aria-label="Go" />}
      >
        Go
      </ButtonLink>,
    )
    const link = screen.getByRole('link', { name: 'Go' })
    expect(link).toHaveClass('mt-1')
    expect(link).toHaveClass('ui-button')
    await userEvent.click(link)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('composes forwarded ref with link ref', () => {
    const outerRef = createRef<HTMLAnchorElement>()
    render(
      <ButtonLink variant="primary" link={<a href="/dest" ref={createRef()} />} ref={outerRef}>
        Label
      </ButtonLink>,
    )
    expect(outerRef.current).toBeInstanceOf(HTMLAnchorElement)
  })
})
