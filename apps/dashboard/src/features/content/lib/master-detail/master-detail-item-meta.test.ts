import { describe, expect, it } from 'vitest'

import { joinMasterDetailCaption, type MasterDetailItemMeta } from './master-detail-item-meta'

const bite: MasterDetailItemMeta = {
  provenance: 'homebrew',
  persistence: 'new',
  kindLabel: 'Natural weapon',
  sectionLabel: 'Actions',
}

describe('joinMasterDetailCaption', () => {
  it('shows kind and unsaved in the list and stacks source, kind, section, and unsaved in detail', () => {
    expect(joinMasterDetailCaption(bite, 'list')).toBe('Natural weapon · Unsaved')
    expect(joinMasterDetailCaption(bite, 'detail', 'Bite')).toBe(
      'Bite · Natural weapon · Actions · Unsaved',
    )
  })

  it('drops unsaved after persistence and keeps level eyebrow without provenance', () => {
    const saved = { ...bite, persistence: 'persisted' as const }
    expect(joinMasterDetailCaption(saved, 'list')).toBe('Natural weapon')
    expect(joinMasterDetailCaption(saved, 'detail')).toBe('Natural weapon · Actions')
    expect(
      joinMasterDetailCaption(
        {
          provenance: 'system',
          persistence: 'persisted',
          eyebrow: 'Level 1',
        },
        'detail',
      ),
    ).toBe('Level 1')
  })

  it('never surfaces provenance on either surface', () => {
    const trait: MasterDetailItemMeta = { provenance: 'homebrew', persistence: 'persisted' }
    expect(joinMasterDetailCaption(trait, 'list')).toBe('')
    expect(joinMasterDetailCaption({ ...trait, persistence: 'new' }, 'detail')).toBe('Unsaved')
    expect(
      joinMasterDetailCaption({ provenance: 'system', persistence: 'persisted' }, 'list'),
    ).toBe('')
    expect(
      joinMasterDetailCaption(
        { provenance: 'system', persistence: 'persisted', kindLabel: 'Weapon' },
        'list',
      ),
    ).toBe('Weapon')
  })

  it('appends summary after kind on list and detail', () => {
    const reference: MasterDetailItemMeta = {
      provenance: 'homebrew',
      persistence: 'persisted',
      kindLabel: 'Action reference',
      summary: 'Uses Antennae',
      sectionLabel: 'Reactions',
    }
    expect(joinMasterDetailCaption(reference, 'list')).toBe('Action reference · Uses Antennae')
    expect(joinMasterDetailCaption(reference, 'detail')).toBe(
      'Action reference · Uses Antennae · Reactions',
    )
    expect(joinMasterDetailCaption({ ...reference, persistence: 'new' }, 'list')).toBe(
      'Action reference · Uses Antennae · Unsaved',
    )
  })

  it('can show summary without kind', () => {
    const packageRow: MasterDetailItemMeta = {
      provenance: 'system',
      persistence: 'persisted',
      summary: '3 items · 10 gp',
    }
    expect(joinMasterDetailCaption(packageRow, 'list')).toBe('3 items · 10 gp')
    expect(joinMasterDetailCaption(packageRow, 'detail')).toBe('3 items · 10 gp')
  })

  it('detail-only section and source segments stay off the list', () => {
    expect(
      joinMasterDetailCaption(
        {
          provenance: 'homebrew',
          persistence: 'persisted',
          kindLabel: 'Custom',
          sectionLabel: 'Actions',
        },
        'list',
      ),
    ).toBe('Custom')
    expect(
      joinMasterDetailCaption(
        {
          provenance: 'homebrew',
          persistence: 'persisted',
          kindLabel: 'Weapon',
        },
        'detail',
        'Bite',
      ),
    ).toBe('Bite · Weapon')
  })

  it('does not emit empty separators', () => {
    expect(
      joinMasterDetailCaption(
        { provenance: 'system', persistence: 'persisted', kindLabel: 'Weapon' },
        'detail',
      ),
    ).toBe('Weapon')
  })
})
