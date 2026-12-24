import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../collapsible.client'

describe('Collapsible', () => {
  it('reveals content when the trigger is activated', async () => {
    const user = userEvent.setup()
    render(
      <Collapsible>
        <CollapsibleTrigger>Show details</CollapsibleTrigger>
        <CollapsibleContent>Hidden heritage notes</CollapsibleContent>
      </Collapsible>,
    )

    expect(screen.queryByText('Hidden heritage notes')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Show details' }))
    expect(screen.getByText('Hidden heritage notes')).toBeVisible()
  })
})
