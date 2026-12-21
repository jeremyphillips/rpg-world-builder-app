import { describe, expect, it } from 'vitest'

import {
  abilityScoreCardChooseOverlayClasses,
  abilityScoreCardFooterClasses,
  abilityScoreCardScoreRowVariants,
  abilityScoreCardScoreSectionVariants,
  abilityScoreCardScoreSlotMinHeightClassesFor,
  abilityScoreCardScoreValueClassesFor,
  abilityScoreCardSelectFilledClusterClasses,
  abilityScoreCardVariants,
} from './ability-score-card.variants'

describe('abilityScoreCardVariants', () => {
  it('emits dash block classes for card chrome and drag states', () => {
    expect(abilityScoreCardVariants({ state: 'resting' })).toBe('dash-ability-score-card')
    expect(abilityScoreCardVariants({ state: 'dragOver' })).toContain(
      'dash-ability-score-card--drag-over',
    )
    expect(abilityScoreCardVariants({ state: 'invalid' })).toContain(
      'dash-ability-score-card--invalid',
    )
    expect(abilityScoreCardVariants({ state: 'resting', interaction: 'select' })).toContain(
      'dash-ability-score-card--interaction-select',
    )
    expect(abilityScoreCardVariants({ scoreLayout: 'choose' })).toContain(
      'dash-ability-score-card--layout-choose',
    )
  })

  it('maps footer and choose overlay to semantic elements', () => {
    expect(abilityScoreCardFooterClasses).toBe('dash-ability-score-card__footer')
    expect(abilityScoreCardChooseOverlayClasses).toBe('dash-ability-score-card__choose')
    expect(abilityScoreCardFooterClasses).not.toContain('ui-button')
  })
})

describe('abilityScoreCardScoreValueClassesFor', () => {
  it('uses the score base with a size modifier', () => {
    expect(abilityScoreCardScoreValueClassesFor('sm')).toBe('text-style-score text-style-score--sm')
    expect(abilityScoreCardScoreValueClassesFor('md')).toBe('text-style-score text-style-score--md')
  })
})

describe('abilityScoreCardScoreSectionVariants', () => {
  it('omits score-to-modifier gap in stepper layout', () => {
    expect(abilityScoreCardScoreSectionVariants({ layout: 'stepper' })).toContain('gap-0')
    expect(abilityScoreCardScoreSectionVariants({ layout: 'stepper' })).not.toContain('gap-2')
  })

  it('keeps gap-2 between score and modifier for centered layout', () => {
    expect(abilityScoreCardScoreSectionVariants({ layout: 'centered' })).toContain('gap-2')
  })
})

describe('abilityScoreCardScoreRowVariants', () => {
  it('centers the score and stepper cluster with gap-2 inside a relative row', () => {
    const classes = abilityScoreCardScoreRowVariants({ layout: 'stepper' })
    expect(classes).toContain('relative')
    expect(classes).toContain('justify-center')
    expect(classes).toContain('gap-2')
  })

  it('centers select-filled layout without absolute positioning on the row', () => {
    const classes = abilityScoreCardScoreRowVariants({ layout: 'select-filled' })
    expect(classes).toContain('justify-center')
    expect(classes).not.toContain('relative')
  })
})

describe('abilityScoreCardSelectFilledClusterClasses', () => {
  it('uses symmetric compact lanes so the numeral stays card-centered', () => {
    expect(abilityScoreCardSelectFilledClusterClasses).toContain('inline-grid')
    expect(abilityScoreCardSelectFilledClusterClasses).toContain(
      'grid-cols-[var(--control-action-compact-height)_auto_var(--control-action-compact-height)]',
    )
  })
})

describe('abilityScoreCardScoreSlotMinHeightClassesFor', () => {
  it('ties min height to score typography line heights', () => {
    expect(abilityScoreCardScoreSlotMinHeightClassesFor('sm')).toContain(
      '--text-score-sm--line-height',
    )
    expect(abilityScoreCardScoreSlotMinHeightClassesFor('md')).toContain(
      '--text-score-md--line-height',
    )
  })
})
