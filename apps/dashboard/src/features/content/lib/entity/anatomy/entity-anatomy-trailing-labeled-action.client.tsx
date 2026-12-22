'use client'

import {
  ActionButton,
  Button,
  CatalogPickerRowAction,
  resolveSelectionOptionCardHeaderActionSize,
  type ContentCardDensity,
} from '@rpg/ui'

import { DetailEntityRowActions } from '../../detail/row/entity/detail-entity-row-actions'
import type { EntityAnatomyTrailingAction } from './entity-anatomy-trailing.types'

export function EntityAnatomyTrailingLabeledAction({
  action,
  density,
}: {
  action: EntityAnatomyTrailingAction
  density?: ContentCardDensity
}) {
  const {
    label,
    onClick,
    ariaLabel,
    variant = 'outline',
    action: actionVerb,
    disabled,
    intent,
    pendingLabel,
    loading,
    failed,
    entityKey,
    tooltip,
    utility,
  } = action

  const size = resolveSelectionOptionCardHeaderActionSize(density ?? 'comfortable')
  const control = intent ? (
    <CatalogPickerRowAction
      intent={intent}
      actionLabel={label}
      pendingLabel={pendingLabel}
      pending={loading}
      disabled={disabled || loading}
      failed={failed}
      entityKey={entityKey}
      tooltip={tooltip}
      variant={variant}
      onClick={onClick}
    />
  ) : actionVerb ? (
    <ActionButton
      action={actionVerb}
      variant={variant}
      size={size}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {label}
    </ActionButton>
  ) : (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {label}
    </Button>
  )

  if (utility) {
    return (
      <DetailEntityRowActions>
        {control}
        {utility}
      </DetailEntityRowActions>
    )
  }

  return control
}
