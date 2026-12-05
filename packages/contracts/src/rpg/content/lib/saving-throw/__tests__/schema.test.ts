import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { contentTraitSchema } from '../../../creature/traits/assignment/schema'
import {
  createMonsterInputSchema,
  monsterActionDraftSchema,
  monsterActionSchema,
} from '../../../monster'
import { MONSTER_TEST_INPUT } from '../../../monster/__tests__/fixtures/test-fixtures'
import { SPECIAL_ACTION_RULES_TEXT_MESSAGE } from '../../../monster/action/refinements/save-refinements'
import {
  CONTENT_TRAIT_KINDS,
  contentTraitKindSchema,
} from '../../../creature/traits/assignment/schema'
import {
  HERITAGE_SAVE_TRAIT_REJECTED_MESSAGE,
  SPECIES_SAVE_DC_REFERENCE_MESSAGE,
} from '../../../creature/traits/assignment/save-constraints'
import { createSpeciesInputSchema } from '../../../species'

const save = {
  method: {
    kind: 'saving-throw' as const,
    ability: 'wis' as const,
    dcSource: { kind: 'fixed' as const, dc: 15 },
  },
  targets: 'each creature in a 30-foot emanation',
  failure: 'The creature is frightened.',
}

function issueMessages(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  if (result.success) return []
  return result.error?.issues.map((issue) => issue.message) ?? []
}

describe('special action rules text', () => {
  it('requires authored rules text when published and rejects legacy prose saves', () => {
    expect(
      monsterActionSchema.safeParse({
        id: 'note',
        kind: 'custom',
        name: 'Note',
        description: '<p>It watches.</p>',
      }).success,
    ).toBe(true)
    expect(
      monsterActionSchema.safeParse({
        id: 'disrupt',
        kind: 'custom',
        name: 'Disrupt Life',
        description: '<p></p>',
        savingThrow: { ...save, success: 'Half damage' },
      }).success,
    ).toBe(false)

    const empty = createMonsterInputSchema.safeParse({
      ...MONSTER_TEST_INPUT,
      actions: [{ id: 'blank', kind: 'custom', name: 'Blank', description: '<p><br></p>' }],
    })
    expect(issueMessages(empty)).toContain(SPECIAL_ACTION_RULES_TEXT_MESSAGE)

    expect(
      issueMessages(
        createMonsterInputSchema.safeParse({
          ...MONSTER_TEST_INPUT,
          actions: [{ id: 'blank', kind: 'custom', name: 'Blank' }],
        }),
      ),
    ).toContain(SPECIAL_ACTION_RULES_TEXT_MESSAGE)
  })

  it('rejects prose savingThrow on draft special rows', () => {
    expect(
      monsterActionDraftSchema.safeParse({
        id: 'glare',
        kind: 'custom',
        savingThrow: { method: { kind: 'saving-throw', ability: 'wis' } },
      }).success,
    ).toBe(false)
  })
})

describe('contentTraitSchema save kind', () => {
  it('parses species body save traits and rejects heritage save options', () => {
    const resolution = {
      selectionMode: 'targets' as const,
      target: { count: 1, kind: 'creature' as const, proximity: { kind: 'reach' as const } },
      method: {
        kind: 'saving-throw' as const,
        ability: 'con' as const,
        dcSource: { kind: 'fixed' as const, dc: 13 },
      },
      effects: [
        {
          id: 'd1',
          kind: 'damage' as const,
          roll: { dice: { count: 2, faces: 6 } },
          damageType: 'fire' as const,
        },
      ],
      outcomes: [
        {
          result: 'failed-save' as const,
          effects: [{ kind: 'effect-reference' as const, effectId: 'd1', amount: 'full' as const }],
        },
        {
          result: 'successful-save' as const,
          effects: [{ kind: 'effect-reference' as const, effectId: 'd1', amount: 'half' as const }],
        },
      ],
    }

    expect(
      contentTraitSchema.safeParse({
        kind: 'save',
        id: 'burst',
        name: 'Heat Pulse',
        resolution,
      }).success,
    ).toBe(true)

    const speciesWithHeritageSave = createSpeciesInputSchema.safeParse({
      slug: 'test-folk',
      name: 'Test Folk',
      creatureType: 'humanoid',
      sizes: ['medium'],
      movement: { walk: 30 },
      traits: [],
      heritage: {
        id: 'lineage',
        name: 'Lineage',
        choose: 1,
        options: [{ kind: 'save', id: 'bad', name: 'Nope', resolution }],
      },
    })
    expect(speciesWithHeritageSave.success).toBe(false)
    expect(issueMessages(speciesWithHeritageSave)).toContain(HERITAGE_SAVE_TRAIT_REJECTED_MESSAGE)
  })

  it('rejects species save traits with shared or caster dc references', () => {
    const baseResolution = {
      selectionMode: 'targets' as const,
      target: { count: 1, kind: 'creature' as const, proximity: { kind: 'reach' as const } },
      method: {
        kind: 'saving-throw' as const,
        ability: 'wis' as const,
        dcSource: {
          kind: 'ability' as const,
          reference: { kind: 'shared' as const, entryId: 'spellcasting' },
          proficient: true,
        },
      },
      effects: [],
      outcomes: [
        { result: 'failed-save' as const, effects: [] },
        { result: 'successful-save' as const, effects: [] },
      ],
    }
    const shared = createSpeciesInputSchema.safeParse({
      slug: 'test-folk',
      name: 'Test Folk',
      creatureType: 'humanoid',
      sizes: ['medium'],
      movement: { walk: 30 },
      traits: [{ kind: 'save', id: 'glare', name: 'Glare', resolution: baseResolution }],
    })
    expect(shared.success).toBe(false)
    expect(issueMessages(shared)).toContain(SPECIES_SAVE_DC_REFERENCE_MESSAGE)

    expect(
      contentTraitSchema.safeParse({
        kind: 'save',
        id: 'glare',
        name: 'Glare',
        resolution: {
          ...baseResolution,
          method: {
            ...baseResolution.method,
            dcSource: {
              kind: 'ability' as const,
              reference: { kind: 'caster' as const },
              proficient: true,
            },
          },
        },
      }).success,
    ).toBe(false)
  })

  it('accepts every CONTENT_TRAIT_KINDS member', () => {
    expect([...CONTENT_TRAIT_KINDS]).toContain('save')
    for (const kind of CONTENT_TRAIT_KINDS) {
      expect(contentTraitKindSchema.safeParse(kind).success, `kind ${kind}`).toBe(true)
    }
  })
})

describe('save throw consolidation deletion sweep', () => {
  const forbiddenIdentifiers = [
    'savingThrowFieldGroup',
    'savingThrowEffect',
    'proseSaveConfigurationFields',
    'savingThrowFieldSchema',
    'formatProseSavingThrowClauses',
    'resolveProseSavingThrowDcFromMethod',
    'proseSavingThrowParagraph',
    'proseSavingThrowProse',
    'envelopeSaveDcDependent',
  ] as const

  function collectViolations(root: string, label: string): string[] {
    const violations: string[] = []
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry)
        if (statSync(full).isDirectory()) {
          if (
            entry === 'node_modules' ||
            entry === 'dist' ||
            entry === 'generated' ||
            entry === '__tests__'
          ) {
            continue
          }
          walk(full)
          continue
        }
        if (!entry.endsWith('.ts') && !entry.endsWith('.tsx')) continue
        if (entry.endsWith('.test.ts') || entry.endsWith('.test.tsx')) continue
        const content = readFileSync(full, 'utf8')
        for (const id of forbiddenIdentifiers) {
          if (content.includes(id)) {
            violations.push(`${label}/${entry}: ${id}`)
          }
        }
      }
    }
    walk(root)
    return violations
  }

  it('leaves no legacy prose save composer identifiers in contracts and dashboard sources', () => {
    const packageRoot = join(import.meta.dirname, '../../../../../..')
    const dashboardSrc = join(packageRoot, '../../apps/dashboard/src')
    const violations = [
      ...collectViolations(join(packageRoot, 'src'), 'contracts'),
      ...collectViolations(dashboardSrc, 'dashboard'),
    ]
    expect(violations).toEqual([])
  })
})
