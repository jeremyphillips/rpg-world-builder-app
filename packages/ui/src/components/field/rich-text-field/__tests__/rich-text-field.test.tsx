import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { RichTextField } from '../rich-text-field'

describe('RichTextField', () => {
  it('labels the editor and renders its toolbar', () => {
    render(<RichTextField id="bio" label="Biography" />)
    expect(screen.getByRole('textbox', { name: 'Biography' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bold' })).toBeInTheDocument()
  })

  it('keeps the editor shell full width inside the control region', () => {
    const { container } = render(<RichTextField id="bio" label="Biography" />)
    const band = container.querySelector('[data-field-control-region] > .flex.w-full')
    const editor = screen.getByRole('textbox', { name: 'Biography' }).closest('.relative')

    expect(band).toHaveClass('w-full', 'min-w-0')
    expect(editor).toHaveClass('w-full', 'min-w-0')
  })

  it('applies field size to the label and matching prose scale', () => {
    render(<RichTextField id="bio" label="Biography" size="sm" />)
    expect(screen.getByText('Biography').closest('label')).toHaveClass('ui-field-label')
    expect(screen.getByText('Biography').closest('[data-field-presentation-size]')).toHaveAttribute(
      'data-field-presentation-size',
      'sm',
    )
    expect(screen.getByRole('textbox', { name: 'Biography' })).toHaveClass('ui-rich-text--sm')
  })

  it('defaults the editor to prose-md', () => {
    render(<RichTextField id="bio" label="Biography" />)
    expect(screen.getByRole('textbox', { name: 'Biography' })).toHaveClass('ui-rich-text--md')
  })

  it('renders the error message and keeps below-label hint visible', () => {
    render(<RichTextField id="bio" label="Biography" hint="Optional." error="Required." />)
    expect(screen.getByRole('alert')).toHaveTextContent('Required.')
    expect(screen.getByText('Optional.')).toBeInTheDocument()
  })

  itAxe('has no axe accessibility violations', async () => {
    const { container } = render(<RichTextField id="bio" label="Biography" />)
    await expectNoAxeViolations(container)
  })
})
