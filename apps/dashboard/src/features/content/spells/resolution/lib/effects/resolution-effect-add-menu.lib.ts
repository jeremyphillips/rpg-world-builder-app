import { nextResolutionEffectId, type SpellAtomicEffectKind } from '@rpg/contracts'
import type { ArrayAddActionConfig } from '@rpg/ui/form'

import { buildEffectArrayAddMenu } from '../../../lib/effects/effect-add-menu.lib'

export const RESOLUTION_EFFECT_KINDS = [
  'damage',
  'healing',
  'temporary-hit-points',
] as const satisfies readonly SpellAtomicEffectKind[]

export type ResolutionEffectKind = (typeof RESOLUTION_EFFECT_KINDS)[number]

function resolutionLibraryIdsFromRows(rows: unknown[]): readonly string[] {
  const ids: string[] = []
  for (const row of rows) {
    if (typeof row !== 'object' || row === null) continue
    const id = Reflect.get(row, 'id')
    if (typeof id === 'string' && id.length > 0) ids.push(id)
  }
  return ids
}

export function createResolutionEffectAppendDefaults(
  kind: ResolutionEffectKind,
  existingIds: readonly string[] = [],
): Record<string, unknown> {
  const id = nextResolutionEffectId(existingIds)

  switch (kind) {
    case 'damage':
      return {
        id,
        kind,
        roll: { dice: { count: 1, faces: 6 } },
        damageType: 'fire',
      }
    case 'healing':
      return {
        id,
        kind,
        roll: { dice: { count: 2, faces: 8 } },
      }
    case 'temporary-hit-points':
      return {
        id,
        kind,
        roll: { dice: { count: 2, faces: 4 }, flat: 4 },
      }
    default: {
      const _exhaustive: never = kind
      return _exhaustive
    }
  }
}

export type ResolutionEffectArrayAddMenuConfig = NonNullable<ArrayAddActionConfig['menu']>

/** Builds the searchable resolution effect template add menu (3 kinds). */
export function buildResolutionEffectArrayAddMenu(): ResolutionEffectArrayAddMenuConfig {
  const baseMenu = buildEffectArrayAddMenu(RESOLUTION_EFFECT_KINDS)

  const mapItems = (existingIds: readonly string[]): ResolutionEffectArrayAddMenuConfig['items'] =>
    baseMenu.items.map((item) => ({
      ...item,
      appendDefaults: () =>
        createResolutionEffectAppendDefaults(item.id as ResolutionEffectKind, existingIds),
    }))

  return {
    ...baseMenu,
    items: mapItems([]),
    resolveItems: (_watched, rows) => mapItems(resolutionLibraryIdsFromRows(rows)),
  }
}
