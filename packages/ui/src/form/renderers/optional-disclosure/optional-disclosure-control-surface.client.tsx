'use client'

import type { ReactNode } from 'react'

import { FieldChromeShell } from '../../../components/ui/field-chrome-shell'
import {
  resolveFieldAnatomyWidth,
  type FieldChrome,
} from '../../../components/ui/field-chrome.variants'
import type { FieldSize } from '../../../components/ui/field.client'
import type { FieldWidth } from '../../../components/ui/field-control.variants'
import { cn } from '../../../lib/utils'

export function OptionalDisclosureControlSurface({
  width,
  chrome,
  presentationSize,
  className,
  children,
}: {
  width?: FieldWidth
  chrome?: FieldChrome
  presentationSize: FieldSize
  className?: string
  children: ReactNode
}) {
  const rootWidth = resolveFieldAnatomyWidth(width, chrome)
  return (
    <div className={cn(rootWidth, 'min-w-0', className)}>
      <FieldChromeShell chrome={chrome} size={presentationSize}>
        {children}
      </FieldChromeShell>
    </div>
  )
}
