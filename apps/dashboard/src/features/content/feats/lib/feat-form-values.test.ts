import { describe, expect, it } from 'vitest'

import {
  FEAT_BENEFIT_STOCK_INTRO_HTML,
  createFeatBenefitSectionId,
  createFeatInputSchema,
} from '@rpg/contracts'

import { requirementEditorDefaultValue } from './requirement-editor-form-schema'
import { buildFeatCreateInput } from './feat-form-values'
import type { FeatFormValues } from './feat-form-fields'

const baseValues = (): FeatFormValues => ({
  name: 'Test Feat',
  category: 'general',
  prerequisiteEditor: requirementEditorDefaultValue(),
  repeatableAllowed: false,
  benefitSections: [],
})

describe('buildFeatCreateInput benefit mapping', () => {
  it('never writes the stock intro into description', () => {
    const sectionId = createFeatBenefitSectionId(() => '11111111-1111-1111-1111-111111111111')
    const input = buildFeatCreateInput({
      ...baseValues(),
      benefitSections: [
        { id: sectionId, name: 'First', description: '<p>One</p>' },
        {
          id: createFeatBenefitSectionId(() => '22222222-2222-2222-2222-222222222222'),
          name: 'Second',
          description: '<p>Two</p>',
        },
      ],
    })
    expect(input.description).toBeUndefined()
    const benefitSections =
      input.benefit != null &&
      typeof input.benefit === 'object' &&
      'sections' in input.benefit &&
      Array.isArray(input.benefit.sections)
        ? input.benefit.sections
        : []
    expect(benefitSections).toHaveLength(2)
    expect(createFeatInputSchema.parse(input)).toEqual(input)
  })

  it('omits benefit when draft save has only blank-name sections', () => {
    const input = buildFeatCreateInput(
      {
        ...baseValues(),
        benefitSections: [
          {
            id: createFeatBenefitSectionId(() => '33333333-3333-3333-3333-333333333333'),
            name: '   ',
            description: '<p>Orphan body</p>',
          },
        ],
      },
      undefined,
      'draft',
    )
    expect(input.benefit).toBeUndefined()
  })

  it('preserves custom description separately from benefit sections', () => {
    const customIntro = '<p>Special intro.</p>'
    const input = buildFeatCreateInput({
      ...baseValues(),
      description: customIntro,
      benefitSections: [
        {
          id: createFeatBenefitSectionId(() => '44444444-4444-4444-4444-444444444444'),
          name: 'Benefit',
          description: '<p>Body</p>',
        },
      ],
    })
    expect(input.description).toBe(customIntro)
    expect(input.description).not.toBe(FEAT_BENEFIT_STOCK_INTRO_HTML)
  })
})
