import { createElement } from 'react'
import { Icon, type IconName, type RadioCardOption } from '@rpg/ui'

import { TABLE_BUILDER_KIND_CARD_DESCRIPTIONS } from './table-builder-copy'
import type { TableBuilderKind } from './table-builder-kind'
import { tableBuilderKindLabel } from './table-builder-kind-label'

export const TABLE_BUILDER_KIND_ICONS = {
  levelProgression: 'chart-no-axes-column',
  general: 'grid-3x3',
} as const satisfies Record<TableBuilderKind, IconName>

export function buildTableBuilderKindRadioOptions(
  orderedKinds: readonly TableBuilderKind[],
): RadioCardOption[] {
  return orderedKinds.map((kind) => ({
    value: kind,
    label: tableBuilderKindLabel(kind),
    description: TABLE_BUILDER_KIND_CARD_DESCRIPTIONS[kind],
    icon: createElement(Icon, {
      name: TABLE_BUILDER_KIND_ICONS[kind],
      size: 'lg',
    }),
  }))
}
