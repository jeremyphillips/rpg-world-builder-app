import * as React from 'react'

import { Button, Icon } from '@rpg/ui'

import { GLOBAL_SEARCH_COPY } from '../../lib/global-search-copy'

export type GlobalSearchTriggerProps = {
  disabled?: boolean
  onOpen: () => void
  className?: string
  'aria-controls'?: string
  'aria-expanded'?: boolean
}

export const GlobalSearchTrigger = React.forwardRef<HTMLButtonElement, GlobalSearchTriggerProps>(
  function GlobalSearchTrigger(
    {
      disabled = false,
      onOpen,
      className,
      'aria-controls': ariaControls,
      'aria-expanded': ariaExpanded,
    },
    ref,
  ) {
    return (
      <Button
        ref={ref}
        type="button"
        variant="ghost"
        size="icon-md"
        aria-label={GLOBAL_SEARCH_COPY.triggerLabel}
        aria-controls={ariaControls}
        aria-expanded={ariaExpanded}
        disabled={disabled}
        onClick={onOpen}
        className={
          className ? `dash-global-search-trigger ${className}` : 'dash-global-search-trigger'
        }
      >
        <Icon name="search" size="owner" className="dash-global-search-trigger__icon" />
        <span className="dash-global-search-trigger__label">{GLOBAL_SEARCH_COPY.triggerLabel}</span>
        <span className="dash-global-search-trigger__hint">
          {GLOBAL_SEARCH_COPY.triggerShortcutHint}
        </span>
      </Button>
    )
  },
)
