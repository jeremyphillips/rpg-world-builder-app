import { describe, expect, it } from 'vitest'

import {
  buildArrayAddMenuItems,
  resolveArrayAddMenuAppendDefaults,
  resolveArrayAddMenuItemPresentation,
} from './array-add-menu.lib'

describe('array-add-menu.lib', () => {
  it('resolves static and factory append defaults', () => {
    expect(resolveArrayAddMenuAppendDefaults({ grantType: 'movement' })).toEqual({
      grantType: 'movement',
    })
    expect(resolveArrayAddMenuAppendDefaults(() => ({ grantType: 'languages' }))).toEqual({
      grantType: 'languages',
    })
  })

  it('applies duplicate policies', () => {
    const item = {
      id: 'movement-bonus',
      label: 'Movement bonus',
      appendDefaults: { grantType: 'movement' },
      isDuplicate: (items: unknown[]) =>
        (items as Array<{ grantType?: string }>).some((row) => row.grantType === 'movement'),
    }

    expect(resolveArrayAddMenuItemPresentation(item, [])).toEqual({ disabled: false })
    expect(resolveArrayAddMenuItemPresentation(item, [{ grantType: 'movement' }])).toEqual({
      disabled: false,
    })
    expect(
      resolveArrayAddMenuItemPresentation({ ...item, duplicatePolicy: 'warn' as const }, [
        { grantType: 'movement' },
      ]),
    ).toEqual({ disabled: false, note: 'Already added' })
    expect(
      resolveArrayAddMenuItemPresentation({ ...item, duplicatePolicy: 'block' as const }, [
        { grantType: 'movement' },
      ]),
    ).toEqual({ disabled: true, note: 'Already added' })
  })

  it('builds button dropdown items from menu config', () => {
    const menu = {
      groups: [{ id: 'combat-traits', label: 'Combat & traits' }],
      items: [
        {
          id: 'movement-bonus',
          label: 'Movement bonus',
          description: 'Increase speed',
          groupId: 'combat-traits',
          appendDefaults: { grantType: 'movement' },
          duplicatePolicy: 'block' as const,
          isDuplicate: (items: unknown[]) =>
            (items as Array<{ grantType?: string }>).some((row) => row.grantType === 'movement'),
        },
      ],
      enableSearch: false as const,
    }

    expect(buildArrayAddMenuItems(menu, [{ grantType: 'movement' }])).toEqual([
      expect.objectContaining({
        id: 'movement-bonus',
        disabled: true,
        note: 'Already added',
      }),
    ])
  })

  it('merges dynamic presentation when duplicate policy allows', () => {
    const menu = {
      groups: [{ id: 'g', label: 'G' }],
      items: [
        {
          id: 'row',
          label: 'Row',
          appendDefaults: { kind: 'a' },
        },
      ],
      enableSearch: false as const,
    }
    const built = buildArrayAddMenuItems(menu, [], {
      presentation: { row: { disabled: true, note: 'Only available for Creature targets' } },
    })
    expect(built[0]).toMatchObject({
      disabled: true,
      note: 'Only available for Creature targets',
    })
    expect(built[0] && 'metadata' in built[0] ? built[0].metadata : undefined).toBeUndefined()
  })

  it('honors disabled and note set on the menu item', () => {
    const built = buildArrayAddMenuItems(
      {
        groups: [],
        items: [
          {
            id: 'healing',
            label: 'Healing',
            appendDefaults: { kind: 'healing' },
            disabled: true,
            note: 'Incomplete effect',
          },
        ],
        enableSearch: false as const,
      },
      [],
    )
    expect(built[0]).toMatchObject({ disabled: true, note: 'Incomplete effect' })
  })
})
