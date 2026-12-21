import { describe, expect, it } from 'vitest'

import { createFeatBenefitSectionId } from '@rpg/contracts'

import { requirementEditorDefaultValue } from './requirement-editor-form-schema'
import { createFeatFormSchema } from './feat-form-fields'

describe('createFeatFormSchema benefit sections', () => {
  it('attaches empty title errors to the benefit row on publish', () => {
    const parsed = createFeatFormSchema().safeParse({
      name: 'Feat',
      category: 'general',
      prerequisiteEditor: requirementEditorDefaultValue(),
      repeatableAllowed: false,
      benefitSections: [
        {
          id: createFeatBenefitSectionId(() => '77777777-7777-7777-7777-777777777777'),
          name: '',
        },
      ],
    })
    expect(parsed.success).toBe(false)
    if (parsed.success) return
    expect(
      parsed.error.issues.some((issue) => issue.path.join('.') === 'benefitSections.0.name'),
    ).toBe(true)
  })
})
