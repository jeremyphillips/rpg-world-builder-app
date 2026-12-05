import { ActionIcon, cn, iconGhostControlVariants } from '@rpg/ui'

import { formatSelectionRemoveLabel } from './selection-remove-action.lib'

type SelectionRemoveActionProps = {
  itemLabel: string
  removeAriaLabel?: string
  onRemove: () => void
  className?: string
}

export function SelectionRemoveAction({
  itemLabel,
  removeAriaLabel,
  onRemove,
  className,
}: SelectionRemoveActionProps) {
  return (
    <button
      type="button"
      className={cn(iconGhostControlVariants({ hover: 'accent', layout: 'flex' }), className)}
      aria-label={removeAriaLabel ?? formatSelectionRemoveLabel(itemLabel)}
      onClick={onRemove}
    >
      <ActionIcon action="remove" size="md" />
    </button>
  )
}
