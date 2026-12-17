'use client'

import { Button } from '../button/button.client'
import { ActionIcon } from '../icon/action-icon.client'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../popover/dropdown-menu.client'
import { Text } from '../typography/text'
import type { CatalogPickerAuxiliaryAction } from './catalog-picker-sheet.types'
import { catalogPickerAuxiliaryActionRowVariants } from './catalog-picker-sheet.variants'

export type CatalogPickerAuxiliaryActionSlotProps = {
  action: CatalogPickerAuxiliaryAction
}

export function CatalogPickerAuxiliaryActionSlot({
  action,
}: CatalogPickerAuxiliaryActionSlotProps) {
  return (
    <div className={catalogPickerAuxiliaryActionRowVariants}>
      {action.state === 'unavailable' ? (
        <Text variant="destructive" className="text-right text-sm">
          {action.message}
        </Text>
      ) : action.state === 'menu' ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="xs" disabled={action.disabled}>
              <ActionIcon action="add" size="owner" />
              {action.label}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {action.items.map((item) => (
              <DropdownMenuItem
                key={item.label}
                disabled={item.disabled}
                onSelect={() => item.onAction()}
              >
                {item.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          disabled={action.disabled}
          onClick={action.onAction}
        >
          <ActionIcon action="add" size="owner" />
          {action.label}
        </Button>
      )}
    </div>
  )
}
