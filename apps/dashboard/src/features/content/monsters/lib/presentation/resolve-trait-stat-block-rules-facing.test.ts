import { describe, expect, it } from 'vitest'

import { resolveTraitStatBlockRulesFacingForFormRow } from './resolve-trait-stat-block-rules-facing'

const monsterHost = {
  name: 'Lich',
  lair: { enabled: true, experience: { mode: 'suggested' as const } },
  forms: { profileFormId: 'true', trueForm: { kind: 'profile' as const }, definedForms: [] },
  movement: [{ mode: 'walk' as const, feet: 30 as const }],
}

describe('resolveTraitStatBlockRulesFacingForFormRow', () => {
  it('formats legendary resistance with lair-enabled stat-block heading', () => {
    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: {
        id: 'legendary-resistance',
        kind: 'template',
        templateId: 'legendary-resistance',
        config: { uses: { normal: 4, inLair: 5 } },
      },
      monster: monsterHost,
    })
    expect(facing?.heading).toBe('Legendary Resistance (4/Day, or 5/Day in Lair)')
    expect(facing?.proseText).toContain('fails a saving throw')
  })

  it('omits in-lair notation when lair enhancements are off', () => {
    const facing = resolveTraitStatBlockRulesFacingForFormRow({
      row: {
        id: 'legendary-resistance',
        kind: 'template',
        templateId: 'legendary-resistance',
        config: { uses: { normal: 4, inLair: 5 } },
      },
      monster: { ...monsterHost, lair: { enabled: false } },
    })
    expect(facing?.heading).toBe('Legendary Resistance (4/Day)')
  })
})
