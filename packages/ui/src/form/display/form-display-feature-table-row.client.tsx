'use client'

import { Card } from '../../components/card/card'
import {
  EntityRowInlineBadge,
  EntityRowInlineDensityProvider,
} from '../../components/list/entity-row-inline-badge.client'
import { Icon } from '../../components/icon/icon'
import { IconContainer } from '../../components/icon/icon-container.client'
import { IdentityRow } from '../../components/list/identity-row.client'
import type { FormDisplayFeatureTableRowBlock } from '../field-config/display-config.types'

export function FormDisplayFeatureTableRow({
  title,
  metadata,
  typeLabel,
}: Omit<FormDisplayFeatureTableRowBlock, 'variant'>) {
  const lead = (
    <IconContainer>
      <Icon name="table" size="owner" />
    </IconContainer>
  )

  return (
    <Card tone="subtle" density="compact" leadMedia={lead}>
      <EntityRowInlineDensityProvider density="compact">
        <IdentityRow
          density="compact"
          heading={title}
          supporting={metadata}
          status={
            typeLabel ? (
              <EntityRowInlineBadge appearance="soft" tone="info">
                {typeLabel}
              </EntityRowInlineBadge>
            ) : undefined
          }
        />
      </EntityRowInlineDensityProvider>
    </Card>
  )
}
