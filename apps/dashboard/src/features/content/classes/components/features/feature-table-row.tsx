import { isValidElement, type ReactNode } from 'react'

import type {
  EntityAnatomyTrailing,
  EntityAnatomyTrailingAction,
} from '@/features/content/lib/entity/anatomy/entity-anatomy-trailing.types'
import { EntityCard } from '@/features/content/lib/entity/surfaces/cards/content/entity-card'
import { Icon, IconContainer } from '@rpg/ui'

import { DetailEntityRowActions } from '../../../lib/detail/row/entity/detail-entity-row-actions'

export type FeatureTableRowModel = {
  title: string
  metadata?: string
  description?: ReactNode
  typeLabel?: string
}

export type FeatureTableRowProps = FeatureTableRowModel & {
  editLabel?: string
  editVariant?: EntityAnatomyTrailingAction['variant']
  editAriaLabel?: string
  onEdit?: () => void
  overflowActions?: ReactNode
}

function resolveTrailing({
  editLabel,
  editVariant,
  editAriaLabel,
  onEdit,
  overflowActions,
}: {
  editLabel: string
  editVariant: EntityAnatomyTrailingAction['variant']
  editAriaLabel: string | undefined
  onEdit?: () => void
  overflowActions: ReactNode | undefined
}): EntityAnatomyTrailing | undefined {
  if (onEdit && overflowActions) {
    return {
      kind: 'action',
      label: editLabel,
      onClick: onEdit,
      variant: editVariant,
      action: 'edit',
      ariaLabel: editAriaLabel,
      utility: isValidElement(overflowActions) ? (
        overflowActions
      ) : (
        <DetailEntityRowActions>{overflowActions}</DetailEntityRowActions>
      ),
    }
  }

  if (onEdit) {
    return {
      kind: 'action',
      label: editLabel,
      onClick: onEdit,
      variant: editVariant,
      action: 'edit',
      ariaLabel: editAriaLabel,
    }
  }

  if (isValidElement(overflowActions)) {
    return { kind: 'utility', content: overflowActions }
  }

  if (overflowActions) {
    return {
      kind: 'utility',
      content: <DetailEntityRowActions>{overflowActions}</DetailEntityRowActions>,
    }
  }

  return undefined
}

export function FeatureTableRow({
  title,
  metadata,
  description,
  typeLabel,
  editLabel = 'Edit',
  editVariant = 'outline',
  editAriaLabel,
  onEdit,
  overflowActions,
}: FeatureTableRowProps) {
  return (
    <EntityCard
      density="compact"
      entity={{
        heading: title,
        supportingMetadata: description || !metadata ? undefined : [metadata],
        description,
        media: (
          <IconContainer>
            <Icon name="table" size="owner" />
          </IconContainer>
        ),
        status: typeLabel
          ? [{ kind: 'badge', label: typeLabel, appearance: 'soft', tone: 'info' }]
          : undefined,
      }}
      trailing={resolveTrailing({
        editLabel,
        editVariant,
        editAriaLabel,
        onEdit,
        overflowActions,
      })}
    />
  )
}
