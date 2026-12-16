import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { RichTextControlAdapter } from './richtext-control-adapter.client'
import { TextareaControlAdapter } from './textarea-control-adapter.client'

describe('text family control adapters', () => {
  it('wires textarea a11y without a field shell', () => {
    const ref = createRef<HTMLTextAreaElement>()
    render(
      <TextareaControlAdapter
        ref={ref}
        id="notes"
        invalid
        describedBy="notes-hint"
        value="hello"
        onChange={vi.fn()}
      />,
    )

    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveAttribute('id', 'notes')
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(textarea).toHaveAttribute('aria-describedby', 'notes-hint')
    expect(ref.current).toBe(textarea)
  })

  it('wires richtext a11y without a field shell', () => {
    render(
      <RichTextControlAdapter
        id="bio"
        label="Biography"
        invalid
        describedBy="bio-hint"
        value="<p>Hello</p>"
        onChange={vi.fn()}
      />,
    )

    const editor = screen.getByRole('textbox', { name: 'Biography' })
    expect(editor).toHaveAttribute('aria-invalid', 'true')
    expect(editor).toHaveAttribute('aria-describedby', 'bio-hint')
  })
})
