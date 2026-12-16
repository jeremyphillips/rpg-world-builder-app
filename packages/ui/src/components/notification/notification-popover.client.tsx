'use client'

import * as PopoverPrimitive from '@radix-ui/react-popover'
import * as React from 'react'

import { cn } from '../../lib/utils'
import { popoverContentVariants } from '../popover/popover-content.variants'
import { Button } from '../button/button.client'
import { Eyebrow } from '../typography/eyebrow'

const NotificationPopoverTitleIdContext = React.createContext<string | null>(null)

export type NotificationPopoverProps = {
  trigger: React.ReactNode
  children: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
  contentClassName?: string
  align?: 'start' | 'center' | 'end'
}

export function NotificationPopover({
  trigger,
  children,
  open,
  onOpenChange,
  contentClassName,
  align = 'end',
}: NotificationPopoverProps) {
  const titleId = React.useId()

  return (
    <NotificationPopoverTitleIdContext.Provider value={titleId}>
      <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange}>
        <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align={align}
            sideOffset={8}
            aria-labelledby={titleId}
            className={cn(
              popoverContentVariants({ tone: 'popover' }),
              'w-[min(100vw-2rem,24rem)]',
              contentClassName,
            )}
          >
            {children}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </NotificationPopoverTitleIdContext.Provider>
  )
}

export type NotificationPopoverHeaderProps = {
  title: string
  actionLabel?: string
  onAction?: () => void
  actionDisabled?: boolean
}

export function NotificationPopoverHeader({
  title,
  actionLabel,
  onAction,
  actionDisabled = false,
}: NotificationPopoverHeaderProps) {
  const titleId = React.useContext(NotificationPopoverTitleIdContext)

  return (
    <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-1">
      <Eyebrow as="h2" size="sm" id={titleId ?? undefined}>
        {title}
      </Eyebrow>
      {actionLabel && onAction ? (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onAction}
          disabled={actionDisabled}
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  )
}
