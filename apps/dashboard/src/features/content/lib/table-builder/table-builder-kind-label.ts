import { GENERAL_TABLE_KIND_ENTRIES, PROGRESSION_TABLE_KIND_ENTRIES } from '@rpg/contracts'

import type { TableBuilderKind } from './table-builder-kind'

const CONTRACT_KIND_LABELS: Record<TableBuilderKind, string> = {
  levelProgression: PROGRESSION_TABLE_KIND_ENTRIES.levelProgression.label,
  general: GENERAL_TABLE_KIND_ENTRIES.general.label,
}

export function tableBuilderKindLabel(kind: TableBuilderKind): string {
  return CONTRACT_KIND_LABELS[kind]
}
