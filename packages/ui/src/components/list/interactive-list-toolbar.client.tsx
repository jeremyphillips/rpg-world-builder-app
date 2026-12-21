'use client'

import * as React from 'react'

import { cn } from '../../lib/utils'

export interface InteractiveListToolbarProps {
  /** Search control row — hosts own input state and ARIA. */
  search: React.ReactNode
  /** Optional filter row rendered below search — hosts own filter UI and state. */
  filter?: React.ReactNode
  className?: string
}

export function InteractiveListToolbar({ search, filter, className }: InteractiveListToolbarProps) {
  return (
    <div className={cn('ui-interactive-list__toolbar', className)}>
      <div className="ui-interactive-list__toolbar-search">{search}</div>
      {filter ? <div className="ui-interactive-list__toolbar-filter">{filter}</div> : null}
    </div>
  )
}
