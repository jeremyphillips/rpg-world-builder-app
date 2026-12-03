import { describe, expect, it } from 'vitest'

import { projectMasterDetailCaption, type MasterDetailItemMeta } from '../master-detail-item-meta'

const naturalWeapon: MasterDetailItemMeta = {
  provenance: 'homebrew',
  persistence: 'new',
  captionContentKey: 'monster-actions',
  captionFacts: { kind: 'natural-weapon' },
  sectionId: 'actions',
}

describe('projectMasterDetailCaption', () => {
  it('shows kind and unsaved in the list and stacks source, kind, section, and unsaved in detail', () => {
    expect(projectMasterDetailCaption(naturalWeapon)).toMatchObject({
      listCaption: 'Natural weapon · Unsaved',
    })
    expect(projectMasterDetailCaption(naturalWeapon, 'Bite')).toMatchObject({
      detailCaption: 'Bite · Natural weapon · Actions · Unsaved',
    })
  })

  it('drops unsaved after persistence and puts level in list eyebrow plus detail caption', () => {
    const saved = { ...naturalWeapon, persistence: 'persisted' as const }
    expect(projectMasterDetailCaption(saved)).toMatchObject({
      listCaption: 'Natural weapon',
      detailCaption: 'Natural weapon · Actions',
    })
    const levelOnly: MasterDetailItemMeta = {
      provenance: 'system',
      persistence: 'persisted',
      captionContentKey: 'class-features',
      captionFacts: { level: 1 },
    }
    expect(projectMasterDetailCaption(levelOnly)).toMatchObject({
      listEyebrow: 'Level 1',
      listCaption: '',
      detailCaption: 'Level 1',
    })
  })

  it('never surfaces provenance on either surface', () => {
    const trait: MasterDetailItemMeta = { provenance: 'homebrew', persistence: 'persisted' }
    expect(projectMasterDetailCaption(trait).listCaption).toBe('')
    expect(projectMasterDetailCaption({ ...trait, persistence: 'new' }).detailCaption).toBe(
      'Unsaved',
    )
    expect(
      projectMasterDetailCaption({ provenance: 'system', persistence: 'persisted' }).listCaption,
    ).toBe('')
    expect(
      projectMasterDetailCaption({
        provenance: 'system',
        persistence: 'persisted',
        captionContentKey: 'monster-actions',
        captionFacts: { kind: 'weapon' },
      }).listCaption,
    ).toBe('Weapon')
  })

  it('uses Custom for custom class features, not Custom feature', () => {
    const customFeature: MasterDetailItemMeta = {
      provenance: 'homebrew',
      persistence: 'persisted',
      captionContentKey: 'class-features',
      captionFacts: { kind: 'custom', level: 3 },
    }
    expect(projectMasterDetailCaption(customFeature)).toMatchObject({
      listEyebrow: 'Level 3',
      listCaption: 'Custom',
      detailCaption: 'Level 3 · Custom',
    })
  })

  it('formats equipment measure without a kind prefix', () => {
    const packageRow: MasterDetailItemMeta = {
      provenance: 'system',
      persistence: 'persisted',
      captionContentKey: 'class-starting-equipment-options',
      captionFacts: { itemCount: 3, wealth: { gp: 10 } },
    }
    expect(projectMasterDetailCaption(packageRow).listCaption).toBe('3 items · 10 GP')
    expect(projectMasterDetailCaption(packageRow).detailCaption).toBe('3 items · 10 GP')
  })

  it('separates true form heading from sizes without Base statistics', () => {
    const trueForm: MasterDetailItemMeta = {
      provenance: 'system',
      persistence: 'persisted',
      captionContentKey: 'monster-defined-forms',
      captionFacts: { designatedTrueForm: true, sizes: ['large', 'huge'] },
    }
    expect(projectMasterDetailCaption(trueForm).listCaption).toBe('True form · Huge or Large')
    expect(projectMasterDetailCaption(trueForm).listCaption).not.toContain('Base statistics')
  })

  it('resolves monster action section ids through configured headings', () => {
    expect(
      projectMasterDetailCaption({
        provenance: 'homebrew',
        persistence: 'new',
        captionContentKey: 'monster-actions',
        captionFacts: { kind: 'custom' },
        sectionId: 'reactions',
      }).detailCaption,
    ).toBe('Custom · Reactions · Unsaved')
  })

  it('detail-only section and source segments stay off the list', () => {
    expect(
      projectMasterDetailCaption({
        provenance: 'homebrew',
        persistence: 'persisted',
        captionContentKey: 'monster-traits',
        captionFacts: { kind: 'custom' },
        sectionId: 'actions',
      }).listCaption,
    ).toBe('Custom')
    expect(
      projectMasterDetailCaption(
        {
          provenance: 'homebrew',
          persistence: 'persisted',
          captionContentKey: 'monster-actions',
          captionFacts: { kind: 'weapon' },
        },
        'Bite',
      ).detailCaption,
    ).toBe('Bite · Weapon')
  })

  it('does not emit empty separators', () => {
    expect(
      projectMasterDetailCaption({
        provenance: 'system',
        persistence: 'persisted',
        captionContentKey: 'monster-actions',
        captionFacts: { kind: 'weapon' },
      }).detailCaption,
    ).toBe('Weapon')
  })
})
