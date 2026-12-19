'use client'

import type { ReactNode } from 'react'

import { Switch } from '../choice/switch.client'

export type MenuToggleLayoutProps = {
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  icon?: ReactNode
  switchAriaLabel?: string
}

/** Label row with trailing switch — shared by topbar theme toggle and menu toggle items. */
export function MenuToggleLayout({
  label,
  checked,
  onCheckedChange,
  disabled,
  icon,
  switchAriaLabel,
}: MenuToggleLayoutProps) {
  return (
    <div className="flex w-full items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-1.5">
        {icon}
        <span className="text-sm">{label}</span>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-label={switchAriaLabel ?? label}
      />
    </div>
  )
}
