import { Button } from '@rpg/ui'

import { CUSTOMIZATION_VIEW_CHANGES_ACTION } from '../customization-labels'

export type ViewChangesActionProps = {
  onClick?: () => void
}

export function ViewChangesAction({ onClick }: ViewChangesActionProps) {
  return (
    <Button type="button" variant="outline" onClick={onClick}>
      {CUSTOMIZATION_VIEW_CHANGES_ACTION}
    </Button>
  )
}
