import { describe, expect, it } from 'vitest'

import { equipmentSchema } from '../../../../../content/equipment'
import type { ClassStored } from '../../../../../content/classes/class'
import { wealthToCopper } from '../../../../../primitives/wealth'
import { indexCharacterBuildCatalog } from '../../../context'
import { createEmptyCharacterBuilderDraft } from '../../../draft/draft'
import { startingEquipmentChoiceSetId } from '../../starting/resolve-starting-equipment-choice-sets'
import {
  deriveEquipmentBudgetSummary,
  fitsStartingEquipmentBudget,
} from '../../starting/equipment-budget'
import { NEUTRAL_EQUIPMENT_RECOMMENDATION } from '../../../../../content/classes/character-creation/equipment-recommendation'
import { resolveEquipmentPickerItems } from '../resolve-equipment-picker-items'

const RULESET = 'srd-cc-5.2.1' as const

const CONTENT_META = {
  rulesetId: RULESET,
  catalogLayer: 'system',
  status: 'published',
  campaignId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} as const

const rope = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:rope`,
  slug: 'rope',
  name: 'Rope',
  description: '',
  cost: { amount: 1, currency: 'gp' },
  weight: { value: 5, unit: 'lb' },
  kind: 'adventuring_gear',
  gearKind: 'general',
})

const chainMail = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:chain-mail`,
  slug: 'chain-mail',
  name: 'Chain Mail',
  description: '',
  cost: { amount: 75, currency: 'gp' },
  weight: { value: 55, unit: 'lb' },
  kind: 'armor',
  category: 'heavy',
  baseAcOffset: 6,
  stealthDisadvantage: true,
  abilityScoreRequirements: { str: 13 },
})

const plateArmor = equipmentSchema.parse({
  ...CONTENT_META,
  id: `${RULESET}:plate-armor`,
  slug: 'plate-armor',
  name: 'Plate Armor',
  description: '',
  cost: { amount: 1500, currency: 'gp' },
  weight: { value: 65, unit: 'lb' },
  kind: 'armor',
  category: 'heavy',
  baseAcOffset: 8,
  stealthDisadvantage: true,
  abilityScoreRequirements: { str: 15 },
})

const storedFighter: ClassStored = {
  ...CONTENT_META,
  id: `${RULESET}:fighter`,
  slug: 'fighter',
  name: 'Fighter',
  primaryAbilities: ['str'],
  hitDie: 10,
  proficiencies: {
    savingThrows: ['str', 'con'],
    armor: { categories: ['light', 'medium', 'heavy', 'shields'], items: [] },
    weapons: { categories: ['simple', 'martial'], items: [] },
    skills: { categories: [], items: [] },
  },
  features: [],
  characterCreation: {
    startingEquipment: {
      choose: 1,
      options: [
        {
          id: 'starting-gold',
          label: 'Starting Gold',
          items: [],
          wealth: { gp: 100 },
        },
      ],
    },
  },
}

const emptyProficiencies = {
  savingThrows: [],
  armor: [],
  weapons: [],
  tools: [],
  skills: [],
  languages: [],
}

describe('resolveEquipmentPickerItems', () => {
  const recommendations = new Map([[rope.id, NEUTRAL_EQUIPMENT_RECOMMENDATION]])

  it('defaults both affordability fields to true when no budget applies', () => {
    const [item] = resolveEquipmentPickerItems({
      equipment: [plateArmor],
      proficiencies: emptyProficiencies,
      recommendations,
    })

    expect(item!.state.purchaseAvailability.status).toBe('available')
    expect(item!.state.isWithinRemainingBudget).toBe(true)
  })

  it('marks items affordable at both starting and remaining budget', () => {
    const [item] = resolveEquipmentPickerItems({
      equipment: [rope],
      proficiencies: emptyProficiencies,
      recommendations,
      budget: {
        starting: { cp: 0, sp: 0, gp: 100, pp: 0 },
        spent: { cp: 0, sp: 0, gp: 0, pp: 0 },
        remaining: { cp: 0, sp: 0, gp: 100, pp: 0 },
      },
    })

    expect(item!.state.purchaseAvailability.status).toBe('available')
    expect(item!.state.isWithinRemainingBudget).toBe(true)
  })

  it('marks items affordable at starting only when remaining is depleted', () => {
    const [item] = resolveEquipmentPickerItems({
      equipment: [chainMail],
      proficiencies: emptyProficiencies,
      recommendations,
      budget: {
        starting: { cp: 0, sp: 0, gp: 100, pp: 0 },
        spent: { cp: 0, sp: 0, gp: 60, pp: 0 },
        remaining: { cp: 0, sp: 0, gp: 40, pp: 0 },
      },
    })

    expect(
      fitsStartingEquipmentBudget(chainMail, {
        starting: { cp: 0, sp: 0, gp: 100, pp: 0 },
        spent: { cp: 0, sp: 0, gp: 60, pp: 0 },
        remaining: { cp: 0, sp: 0, gp: 40, pp: 0 },
      }),
    ).toBe(true)
    expect(item!.state.purchaseAvailability.status).toBe('unaffordable')
    expect(item!.state.isWithinRemainingBudget).toBe(false)
  })

  it('marks items unaffordable at both budgets when cost exceeds starting', () => {
    const [item] = resolveEquipmentPickerItems({
      equipment: [plateArmor],
      proficiencies: emptyProficiencies,
      recommendations,
      budget: {
        starting: { cp: 0, sp: 0, gp: 100, pp: 0 },
        spent: { cp: 0, sp: 0, gp: 0, pp: 0 },
        remaining: { cp: 0, sp: 0, gp: 100, pp: 0 },
      },
    })

    expect(item!.state.purchaseAvailability.status).toBe('unaffordable')
    expect(item!.state.isWithinRemainingBudget).toBe(false)
  })

  it('marks only prices above the starting-purse ceiling', () => {
    const budget = {
      starting: { cp: 0, sp: 0, gp: 7, pp: 0 },
      spent: { cp: 0, sp: 0, gp: 0, pp: 0 },
      remaining: { cp: 0, sp: 0, gp: 7, pp: 0 },
    }
    const ceilingCp = wealthToCopper({ cp: 0, sp: 0, gp: 110, pp: 0 })
    const [within, above, unpriced] = resolveEquipmentPickerItems({
      equipment: [
        chainMail,
        plateArmor,
        equipmentSchema.parse({
          ...CONTENT_META,
          id: `${RULESET}:amulet`,
          slug: 'amulet',
          name: 'Amulet',
          description: '',
          cost: null,
          kind: 'magic_item',
          rarity: 'rare',
          magicItemCategory: 'wondrous_item',
        }),
      ],
      proficiencies: emptyProficiencies,
      recommendations,
      budget,
      purchaseBudgetCeilingCp: ceilingCp,
    })

    expect(within!.state.purchaseAvailability.status).toBe('unaffordable')
    expect(within!.state.exceedsPurchaseBudgetCeiling).toBe(false)
    expect(above!.state.purchaseAvailability.status).toBe('unaffordable')
    expect(above!.state.exceedsPurchaseBudgetCeiling).toBe(true)
    expect(unpriced!.state.purchaseAvailability.status).toBe('unavailableForPurchase')
    expect(unpriced!.state.exceedsPurchaseBudgetCeiling).toBe(false)
  })

  it('marks unavailable equipment as outside the remaining budget', () => {
    const unpriced = equipmentSchema.parse({
      id: `${RULESET}:amulet-of-health`,
      slug: 'amulet-of-health',
      rulesetId: RULESET,
      catalogLayer: 'system',
      status: 'published',
      campaignId: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      name: 'Amulet of Health',
      description: '',
      cost: null,
      kind: 'magic_item',
      rarity: 'rare',
      magicItemCategory: 'wondrous_item',
    })

    const [item] = resolveEquipmentPickerItems({
      equipment: [unpriced],
      proficiencies: emptyProficiencies,
      recommendations,
      budget: {
        starting: { cp: 0, sp: 0, gp: 100, pp: 0 },
        spent: { cp: 0, sp: 0, gp: 0, pp: 0 },
        remaining: { cp: 0, sp: 0, gp: 100, pp: 0 },
      },
    })

    expect(item!.state.purchaseAvailability).toEqual({
      status: 'unavailableForPurchase',
      reason: 'no_market_price',
    })
    expect(item!.state.isWithinRemainingBudget).toBe(false)
  })

  it('keeps remaining within starting on derived budgets', () => {
    const catalogIndex = indexCharacterBuildCatalog({
      species: [],
      classes: [storedFighter],
      spells: [],
      equipment: [rope],
      skillProficiencies: [],
      organizations: [],
      feats: [],
      languages: [],
    })

    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: storedFighter.id, level: 1 as const },
      choiceSelections: {
        [startingEquipmentChoiceSetId(storedFighter.id)]: ['starting-gold'],
      },
      equipment: {
        mode: 'package' as const,
        purchases: [
          {
            equipmentId: rope.id,
            quantity: 3,
            sourceMode: 'startingGold' as const,
            origin: 'picker' as const,
          },
        ],
        editedSincePackageSelection: true,
      },
    }

    const budget = deriveEquipmentBudgetSummary(draft, catalogIndex)
    expect(budget).toBeDefined()
    expect(wealthToCopper(budget!.remaining)).toBeLessThanOrEqual(wealthToCopper(budget!.starting))
  })
})
