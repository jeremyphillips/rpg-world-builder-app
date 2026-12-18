import { describe, expect, it } from 'vitest'

import { reincarnateSpeciesTableFixture } from '@rpg/contracts'
import { RICH_TEXT_TABLE_EMBED_ATTR } from '@rpg/ui'
import { areFormValuesEqual } from '@rpg/ui/form'

import { makeSpell } from '@/test/fixtures/factories/spell'

import { spellFormSchema, type SpellFormValues } from './spell-form-fields'
import type { FormIssue } from '@rpg/ui/form'
import { ELDRITCH_BLAST_RESOLUTION } from '@rpg/contracts'

import { mapWireIssuesToAuthoring } from '../../lib/forms/shells/submit/pipeline/map-wire-issues-to-authoring.lib'
import { resolutionToForm } from '../resolution/lib/form/resolution-form-values'
import {
  buildSpellCreateInput,
  buildSpellPreparedWrite,
  spellCastingTimeFromFormValues,
  spellCastingTimeToFormValues,
  spellCreateDefaultValues,
  SPELL_SCALING_FORM_DEFAULTS,
  spellScalingProseFromForm,
  spellScalingTogglesFromStored,
  spellToFormValues,
} from './spell-form-values'

function publishReadySpellFormValues(overrides: Partial<SpellFormValues> = {}): SpellFormValues {
  return {
    name: 'Test Spell',
    school: 'evocation',
    level: 1,
    classIds: ['wizard'],
    castingTime: {
      normal: { value: 1, unit: 'action' },
      canBeCastAsRitual: false,
    },
    range: { kind: 'self' },
    duration: { kind: 'instantaneous' },
    components: { verbal: true, somatic: true },
    areaOfEffect: spellCreateDefaultValues.areaOfEffect!,
    effects: [],
    ...SPELL_SCALING_FORM_DEFAULTS,
    ...overrides,
  } as SpellFormValues
}

describe('spell casting time form values', () => {
  it('round-trips a reaction trigger as authored prose', () => {
    const stored = spellCastingTimeFromFormValues({
      normal: { value: 1, unit: 'reaction', trigger: 'when you are hit' },
      canBeCastAsRitual: false,
    })
    expect(stored.normal.trigger).toEqual({ text: 'when you are hit' })
    expect(spellCastingTimeToFormValues(stored).normal.trigger).toBe('when you are hit')
  })

  it('omits a trigger unless the casting time is a reaction', () => {
    const stored = spellCastingTimeFromFormValues({
      normal: { value: 1, unit: 'action', trigger: 'when you are hit' },
      canBeCastAsRitual: false,
    })
    expect(stored.normal.trigger).toBeUndefined()
  })

  it('requires reaction trigger prose before publish', () => {
    const result = spellFormSchema.safeParse(
      publishReadySpellFormValues({
        castingTime: {
          normal: { value: 1, unit: 'reaction' },
          canBeCastAsRitual: false,
        },
      }),
    )
    expect(result.success).toBe(false)
  })
})

describe('SPELL_SCALING_FORM_DEFAULTS', () => {
  it('keeps scaling toggles off in create defaults', () => {
    expect(spellCreateDefaultValues.hasCantripScaling).toBe(false)
    expect(spellCreateDefaultValues.hasHigherLevelSlotEffect).toBe(false)
  })
})

describe('spellScalingTogglesFromStored', () => {
  it('derives toggles from non-empty scaling prose', () => {
    expect(
      spellScalingTogglesFromStored({
        cantripScaling: '<p>At 5th level, the range increases.</p>',
        higherLevelSlotEffect: '<p>Damage increases by 1d6 per slot above 1.</p>',
      }),
    ).toEqual({
      hasCantripScaling: true,
      hasHigherLevelSlotEffect: true,
    })
  })

  it('treats empty rich text as disabled toggles', () => {
    expect(
      spellScalingTogglesFromStored({
        cantripScaling: '<p></p>',
        higherLevelSlotEffect: '   ',
      }),
    ).toEqual({
      hasCantripScaling: false,
      hasHigherLevelSlotEffect: false,
    })
  })
})

describe('spellScalingProseFromForm', () => {
  it('strips empty rich text before wire', () => {
    expect(
      spellScalingProseFromForm({
        cantripScaling: '<p></p>',
        higherLevelSlotEffect: '<p>Targets one additional creature for each slot above 1.</p>',
      }),
    ).toEqual({
      cantripScaling: undefined,
      higherLevelSlotEffect: '<p>Targets one additional creature for each slot above 1.</p>',
    })
  })
})

describe('spellToFormValues level chips', () => {
  it('round-trips hydrated string level through publish wire input', () => {
    const formValues = spellToFormValues(makeSpell({ level: 0 }))
    const input = buildSpellCreateInput({
      ...publishReadySpellFormValues(),
      ...formValues,
    })
    expect(input.level).toBe(0)
  })

  it('hydrates level as a string matching single chips storage', () => {
    const cantrip = spellToFormValues(makeSpell({ level: 0 }))
    expect(cantrip.level).toBe('0')
    expect(areFormValuesEqual({ level: cantrip.level }, { level: '0' })).toBe(true)
    expect(areFormValuesEqual({ level: cantrip.level }, { level: 0 })).toBe(false)

    const leveled = spellToFormValues(makeSpell({ level: 3 }))
    expect(leveled.level).toBe('3')
  })
})

describe('spellToFormValues scaling toggles', () => {
  it('hydrates form-only toggles from stored scaling prose', () => {
    expect(
      spellToFormValues(
        makeSpell({
          level: 0,
          cantripScaling: '<p>At 5th level, the range increases.</p>',
        }),
      ),
    ).toMatchObject({
      hasCantripScaling: true,
      hasHigherLevelSlotEffect: false,
      cantripScaling: '<p>At 5th level, the range increases.</p>',
    })
  })
})

const reincarnateEmbedHtml = `<div ${RICH_TEXT_TABLE_EMBED_ATTR}="reincarnate-species"></div>`

describe('buildSpellCreateInput description tables', () => {
  it('omits tables when description embed was removed but form tables[] still has the row', () => {
    const input = buildSpellCreateInput(
      publishReadySpellFormValues({
        description: '<p>Embed removed by undo.</p>',
        tables: [reincarnateSpeciesTableFixture],
      }),
    )

    expect(input).not.toHaveProperty('tables')
  })

  it('prunes orphan tables when the embed was deleted from description', () => {
    const input = buildSpellCreateInput(
      publishReadySpellFormValues({
        description: '<p>Table deleted from prose.</p>',
        tables: [reincarnateSpeciesTableFixture],
      }),
    )

    expect(input.tables).toBeUndefined()
  })

  it('keeps only referenced tables when multiple rows exist but one embed remains', () => {
    const tableB = { ...reincarnateSpeciesTableFixture, id: 'table-b', name: 'Table B' }

    const input = buildSpellCreateInput(
      publishReadySpellFormValues({
        description: `<div ${RICH_TEXT_TABLE_EMBED_ATTR}="table-b"></div>`,
        tables: [reincarnateSpeciesTableFixture, tableB],
      }),
    )

    expect(input.tables?.map((table) => table.id)).toEqual(['table-b'])
  })

  it('persists tables again after embed redo when form tables[] was kept in session', () => {
    const input = buildSpellCreateInput(
      publishReadySpellFormValues({
        description: reincarnateEmbedHtml,
        tables: [reincarnateSpeciesTableFixture],
      }),
    )

    expect(input.tables).toEqual([reincarnateSpeciesTableFixture])
  })
})

describe('buildSpellCreateInput scaling prose', () => {
  it('omits form-only toggles and empty scaling prose from publish input', () => {
    const input = buildSpellCreateInput(
      publishReadySpellFormValues({
        hasCantripScaling: true,
        hasHigherLevelSlotEffect: true,
        cantripScaling: '<p></p>',
        higherLevelSlotEffect: '<p>Damage increases by 1d6 per slot above 1.</p>',
      }),
    )

    expect(input).not.toHaveProperty('hasCantripScaling')
    expect(input).not.toHaveProperty('hasHigherLevelSlotEffect')
    expect(input.cantripScaling).toBeUndefined()
    expect(input.higherLevelSlotEffect).toBe('<p>Damage increases by 1d6 per slot above 1.</p>')
  })
})

const preparedWriteIssue = (path: string): FormIssue => ({
  path,
  message: 'bad',
  severity: 'field',
})

describe('buildSpellPreparedWrite resolution provenance', () => {
  it('records effect row compaction when empty effect rows drop', () => {
    const eldritchBlast = resolutionToForm(ELDRITCH_BLAST_RESOLUTION)!
    const values = publishReadySpellFormValues({
      resolution: {
        ...eldritchBlast,
        effects: [
          { id: 'dropped', kind: 'damage' as const, roll: {}, damageType: 'force' },
          ...eldritchBlast.effects,
        ],
      },
    })
    const { provenance } = buildSpellPreparedWrite(values, undefined, 'publish')
    expect(provenance.filteredRowIndexBySourceIndex?.['resolution.effects']?.[1]).toBe(0)
    const { issues } = mapWireIssuesToAuthoring(
      [preparedWriteIssue('resolution.effects.0.damageType')],
      provenance,
    )
    expect(issues[0]!.path).toBe('resolution.effects.1.damageType')
  })
})
