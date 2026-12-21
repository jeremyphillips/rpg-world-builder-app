import type { ComponentProps } from 'react'
import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import { describe, expect, it } from 'vitest'

import { ComboboxSearchField, ComboboxTrigger } from '../combobox-field-parts.client'
import { Field } from '../../anatomy/field.client'

function renderComboboxTrigger(props: ComponentProps<typeof ComboboxTrigger>) {
  return render(
    <PopoverPrimitive.Root>
      <Field.Root id="weapon" size="md">
        <ComboboxTrigger {...props} />
      </Field.Root>
    </PopoverPrimitive.Root>,
  )
}

describe('ComboboxTrigger', () => {
  it('uses semantic trigger shell with ValueSlot and CaretSlot anatomy', () => {
    renderComboboxTrigger({
      listboxId: 'weapon-listbox',
      open: false,
      size: 'md',
      triggerText: 'Choose weapon…',
      muted: true,
    })

    const trigger = screen.getByRole('combobox')
    expect(trigger).toHaveClass('ui-field-control--trigger', 'ui-field-control--trigger-fill')
    expect(trigger.querySelector('[data-select-value-slot]')).toBeInTheDocument()
    expect(trigger.querySelector('[data-select-caret-slot]')).toBeInTheDocument()
  })

  it('inherits compact control type scale from the sm trigger shell', () => {
    renderComboboxTrigger({
      listboxId: 'weapon-listbox',
      open: false,
      size: 'sm',
      triggerText: 'Choose weapon…',
      muted: true,
    })

    const trigger = screen.getByRole('combobox')
    expect(trigger).toHaveClass('ui-field-control--sm')

    const value = trigger.querySelector('[data-select-value-slot] span')
    expect(value).toHaveClass('min-w-0', 'truncate')
    expect(value).not.toHaveClass('text-xs', 'text-sm', 'text-md', 'text-base')
  })

  it('shows a spinner inside the caret slot while loading', () => {
    renderComboboxTrigger({
      listboxId: 'weapon-listbox',
      open: false,
      size: 'md',
      triggerText: 'Choose weapon…',
      loading: true,
      muted: true,
    })

    const trigger = screen.getByRole('combobox')
    expect(trigger).toHaveAttribute('aria-busy', 'true')
    expect(trigger.querySelector('[data-select-caret-slot] [role="status"]')).toBeInTheDocument()
  })
})

describe('ComboboxSearchField', () => {
  it('mounts embedded SearchBar directly in the toolbar search slot without an extra padded wrapper', () => {
    const { container } = render(
      <ComboboxSearchField
        searchPlaceholder="Search options"
        listboxId="options-listbox"
        searchId="options-search"
        size="md"
        query=""
        onQueryChange={() => undefined}
        searchInputRef={createRef()}
      />,
    )

    const toolbarSearch = container.querySelector('.ui-interactive-list__toolbar-search')
    expect(toolbarSearch).toBeInTheDocument()
    const embeddedHost = toolbarSearch?.querySelector('.ui-search-bar--embedded-host')
    expect(embeddedHost?.parentElement).toBe(toolbarSearch)
    expect(toolbarSearch?.querySelector('.px-3')).toBeNull()
  })

  it('exposes a single toolbar horizontal inset on the search slot', () => {
    const { container } = render(
      <ComboboxSearchField
        searchPlaceholder="Search"
        listboxId="lb"
        searchId="search"
        size="sm"
        query="fire"
        onQueryChange={() => undefined}
        searchInputRef={createRef()}
      />,
    )

    const toolbarSearch = container.querySelector('.ui-interactive-list__toolbar-search')
    expect(toolbarSearch).toHaveClass('ui-interactive-list__toolbar-search')
    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeInTheDocument()
  })
})
