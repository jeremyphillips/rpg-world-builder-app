import type { ReactNode } from 'react'

import { cn } from '../../../lib/utils'
import type { FieldSize } from './field.client'
import {
  hasActiveFieldChrome,
  resolveFieldChromeClassNames,
  type FieldChrome,
} from './field-chrome.variants'

export interface FieldChromeShellProps {
  chrome?: FieldChrome
  size?: FieldSize
  className?: string
  children: ReactNode
}

/** Wraps field anatomy (label + hint + control) when chrome is active. */
export function FieldChromeShell({
  chrome,
  size = 'md',
  className,
  children,
}: FieldChromeShellProps) {
  const chromeClasses = resolveFieldChromeClassNames(chrome, size)
  if (!chromeClasses) {
    return className ? <div className={className}>{children}</div> : <>{children}</>
  }

  return <div className={cn(chromeClasses, className)}>{children}</div>
}

/** Wraps inline checkbox/switch rows when `chrome` is panel or outline. */
export function wrapFieldInlineControl({
  chrome,
  size = 'md',
  className,
  children,
}: FieldChromeShellProps): ReactNode {
  return (
    <FieldChromeShell chrome={chrome} size={size} className={className}>
      {children}
    </FieldChromeShell>
  )
}

/** Hoists active field chrome outside `Field.Root` so anatomy regions stay direct children. */
export function wrapFieldAnatomyChrome({
  chrome,
  size = 'md',
  children,
}: Omit<FieldChromeShellProps, 'className'>): ReactNode {
  if (!hasActiveFieldChrome(chrome)) return children
  return (
    <FieldChromeShell chrome={chrome} size={size}>
      {children}
    </FieldChromeShell>
  )
}
