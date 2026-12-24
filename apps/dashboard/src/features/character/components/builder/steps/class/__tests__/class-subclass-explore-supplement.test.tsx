import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { ClassSubclassExploreSupplement } from '../class-subclass-explore-supplement'

describe('ClassSubclassExploreSupplement', () => {
  it('announces unlock level and calls onExplore', async () => {
    const user = userEvent.setup()
    const onExplore = vi.fn()

    render(<ClassSubclassExploreSupplement unlockLevel={3} onExplore={onExplore} />)

    expect(screen.getByText('Available at level 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Explore subclasses' }))
    expect(onExplore).toHaveBeenCalledOnce()
  })

  itAxe('has no axe violations', async () => {
    const { container } = render(
      <ClassSubclassExploreSupplement unlockLevel={3} onExplore={() => undefined} />,
    )
    await expectNoAxeViolations(container)
  })
})
