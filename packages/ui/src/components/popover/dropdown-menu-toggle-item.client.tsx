'use client'

import type { ReactNode } from 'react'

import { DropdownMenuItem } from './dropdown-menu.client'
import { MenuToggleLayout } from './menu-toggle-layout.client'

export type DropdownMenuToggleItemProps = {
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  icon?: ReactNode
  switchAriaLabel?: string
}

/**
 * Checked menu row with trailing switch. Keeps the menu open and uses one activation
 * surface (the switch) so focus does not jump between nested controls.
 */
export function DropdownMenuToggleItem({
  label,
  checked,
  onCheckedChange,
  disabled,
  icon,
  switchAriaLabel,
}: DropdownMenuToggleItemProps) {
  return (
    <DropdownMenuItem disabled={disabled} onSelect={(event) => event.preventDefault()}>
      <MenuToggleLayout
        label={label}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        icon={icon}
        switchAriaLabel={switchAriaLabel}
      />
    </DropdownMenuItem>
  )
}
