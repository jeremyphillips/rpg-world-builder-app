import { describe, expect, it } from 'vitest'
import { resolvedDisplayNameName } from '../../../../primitives/identity/resolved-display-name'

import '../../../mechanical-definition-registrations'
import { contentTraitSchema } from '../../../lib/grants/grants'
import { monsterPresetTraitSchema } from '../../trait-presets/trait-preset-schema'
import { createMonsterInputSchema } from '../../../monster'
import { MONSTER_TEST_BODY } from '../../../monster/__tests__/fixtures/test-fixtures'
import {
  resolveCreatureTraitAssignmentDisplayName,
  resolveTraitDisplayName,
} from '../../../naming/resolve-trait-display-name'
import { resolveActionDisplayName } from '../../../naming/resolve-action-display-name'

describe('trait and preset identity validation', () => {
  it('rejects unknown template preset identity on publish', () => {
    const result = contentTraitSchema.safeParse({
      kind: 'template',
      id: 'light',
      templateId: 'light-sensitivity',
      familyId: 'light-sensitivity',
      recognizedPresetId: 'not-a-preset',
    })
    expect(result.success).toBe(false)
  })

  it('rejects unknown monster preset family on publish', () => {
    const result = createMonsterInputSchema.safeParse({
      slug: 'bad-preset',
      ...MONSTER_TEST_BODY,
      traits: [
        {
          id: 'pack',
          definitionId: 'pack-tactics',
          familyId: 'missing-family',
        },
      ],
    })
    expect(result.success).toBe(false)
  })

  it('rejects invalid preset identity on publish even when nameOverride is present', () => {
    const result = createMonsterInputSchema.safeParse({
      slug: 'override-preset',
      ...MONSTER_TEST_BODY,
      traits: [
        {
          id: 'pack',
          definitionId: 'pack-tactics',
          familyId: 'missing-family',
          nameOverride: 'Custom Pack',
        },
      ],
    })
    expect(result.success).toBe(false)
  })

  it('still resolves override display names for invalid stored identity fields', () => {
    expect(
      resolvedDisplayNameName(
        resolveCreatureTraitAssignmentDisplayName({
          definitionId: 'pack-tactics',
          familyId: 'missing-family',
          nameOverride: 'Custom Pack',
        }),
      ),
    ).toBe('Custom Pack')
  })
})

describe('identity round-trip', () => {
  it('round-trips hold-breath preset identity through publish schema', () => {
    const parsed = monsterPresetTraitSchema.parse({
      id: 'hold',
      definitionId: 'hold-breath',
      count: 15,
      unit: 'minute',
      nameOverride: 'Deep Breath',
    })
    expect(parsed).toMatchObject({
      definitionId: 'hold-breath',
      nameOverride: 'Deep Breath',
    })
    expect(resolvedDisplayNameName(resolveCreatureTraitAssignmentDisplayName(parsed))).toBe(
      'Deep Breath',
    )
  })

  it('resolves monster preset, template, and action names from stored fields', () => {
    expect(
      resolvedDisplayNameName(
        resolveCreatureTraitAssignmentDisplayName({ definitionId: 'pack-tactics' }),
      ),
    ).toBe('Pack Tactics')

    expect(
      resolvedDisplayNameName(
        resolveTraitDisplayName({
          kind: 'template',
          id: 'lr',
          templateId: 'legendary-resistance',
          config: { uses: { normal: 3 } },
        }),
      ),
    ).toBe('Legendary Resistance')

    expect(
      resolvedDisplayNameName(
        resolveActionDisplayName({
          action: {
            kind: 'natural-weapon',
            familyId: 'natural-attack',
            recognizedPresetId: 'bite',
          },
        }),
      ),
    ).toBe('Bite')
  })

  it('resolves grant trait display names from grant vocabulary', () => {
    expect(
      resolvedDisplayNameName(
        resolveTraitDisplayName({
          kind: 'grant',
          id: 'darkvision',
          grantGroups: [
            { grants: [{ id: 'sense-1', kind: 'sense', type: 'darkvision', range: 60 }] },
          ],
        }),
      ),
    ).toBe('Darkvision')
  })
})
