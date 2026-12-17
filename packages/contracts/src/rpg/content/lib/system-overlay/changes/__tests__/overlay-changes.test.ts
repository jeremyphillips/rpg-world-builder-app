import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import {
  BITE_ACTION,
  MONSTER_TEST_BODY,
  SPELLCASTING_ACTION,
} from '../../../../monster/__tests__/fixtures/test-fixtures'
import { reincarnateSpeciesTableFixture } from '../../../../tables/general-table-fixtures'
import { ELDRITCH_BLAST_RESOLUTION } from '../../../../spell/resolution/fixtures'
import { buildSystemOverlayIntent } from '../../build-intent'
import {
  overlayImmaterialIdRows,
  overlayOrderedList,
  overlayRestoreIdRows,
} from '../../overlay-presets'
import { overlayPolicyForParticipant } from '../../participant-policies'
import { systemOverlayParticipants, type SystemOverlayParticipantId } from '../../participants'
import { compileOverlayPolicy } from '../../compile-policy'
import { resolveSystemOverlayChangeSummary, resolveSystemOverlayChanges } from '../resolve'
import { summarizeOverlayChangeEntries, summarizeOverlayChanges } from '../summarize'
import { walkOverlayChanges } from '../walk'
import { createCollectingSink } from '../sinks'
import {
  expectUniqueEntryKeys,
  isEmptyIntent,
  participantPolicy,
  representativeParticipantDraft,
  resolveEntries,
  roundTripEffective,
  walkEntries,
} from './overlay-changes-test-helpers'

const traitRowSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  note: z.string().optional(),
})

const fixtureSchema = z.object({
  name: z.string().min(1),
  tags: overlayOrderedList(z.string()),
  traits: overlayRestoreIdRows(traitRowSchema),
  meta: z
    .object({
      label: z.string().optional().nullable(),
    })
    .optional(),
})

const policy = (() => {
  const compiled = compileOverlayPolicy(fixtureSchema)
  if (!compiled.ok) throw new Error(compiled.issues.join('\n'))
  return compiled.policy
})()

const seed = {
  name: 'Owlbear',
  tags: ['beast', 'monstrosity'],
  traits: [{ id: 'keen-sight', name: 'Keen Sight' }],
}

const FEAT_PREREQUISITE_SEED = {
  kind: 'all',
  requirements: [
    { kind: 'minLevel', level: 4 },
    {
      kind: 'any',
      requirements: [
        { kind: 'abilityMinimum', ability: 'str', minimum: 13 },
        { kind: 'abilityMinimum', ability: 'dex', minimum: 13 },
      ],
    },
  ],
} as const

const CLASS_PILOT_BODY = {
  name: 'Fighter',
  description: '<p>A master of martial combat.</p>',
  primaryAbilities: ['str'],
  hitDie: 10,
  proficiencies: {
    savingThrows: ['str', 'con'],
    armor: { categories: ['light', 'medium', 'heavy', 'shields'], items: [] },
    weapons: { categories: ['simple', 'martial'], items: [] },
    skills: { categories: [], items: [] },
  },
  characterCreation: {
    proficiencies: {
      skills: {
        choices: [
          {
            id: 'class-skills',
            label: 'Fighter Skills',
            choose: 2,
            from: ['acrobatics', 'athletics', 'history'],
          },
        ],
      },
    },
    abilityScoreOrder: ['str', 'dex', 'con', 'cha', 'wis', 'int'],
    startingEquipment: {
      choose: 1,
      options: [
        {
          id: 'standard-equipment',
          label: 'Standard Equipment',
          items: [
            {
              id: 'leather-armor',
              kind: 'grant',
              target: { source: 'equipment', equipmentSlug: 'leather-armor' },
              quantity: 1,
              equipped: true,
            },
          ],
        },
      ],
    },
  },
  features: [
    { kind: 'custom', id: 'second-wind', name: 'Second Wind', level: 1 },
    { kind: 'subclass-choice', id: 'fighter-subclass', name: 'Fighter Subclass', level: 3 },
  ],
} as const

const SPELL_PILOT_BODY = {
  name: 'Eldritch Blast',
  description: '<p>A beam of crackling energy.</p>',
  school: 'evocation',
  level: 0,
  classIds: ['warlock'],
  castingTime: { normal: { value: 1, unit: 'action' }, canBeCastAsRitual: false },
  range: { kind: 'distance', value: { value: 120, unit: 'ft' } },
  duration: { kind: 'instantaneous' },
  components: { verbal: true, somatic: true },
  resolution: ELDRITCH_BLAST_RESOLUTION,
  tables: [reincarnateSpeciesTableFixture],
} as const

describe('walkOverlayChanges', () => {
  it('emits one value entry for a changed scalar', () => {
    const effective = { ...seed, name: 'Custom Owlbear' }
    const { sink, entries } = createCollectingSink()
    walkOverlayChanges(seed, effective, policy, sink, { touched: 'all' })
    expect(entries).toEqual([
      expect.objectContaining({
        unit: 'value',
        kind: 'changed',
        path: 'name',
        seedValue: 'Owlbear',
        campaignValue: 'Custom Owlbear',
      }),
    ])
  })

  it('treats undefined and absent optional fields as equal', () => {
    const effective = { ...seed, meta: undefined }
    delete (effective as { meta?: unknown }).meta
    const { sink, entries } = createCollectingSink()
    walkOverlayChanges(seed, effective, policy, sink, { touched: 'all' })
    expect(entries).toHaveLength(0)
  })

  it('counts nullable null distinct from absent', () => {
    const schema = z.object({ meta: z.object({ label: z.string().nullable() }).optional() })
    const nullablePolicy = compileOverlayPolicy(schema)
    if (!nullablePolicy.ok) throw new Error('policy compile failed')
    const base = { meta: { label: 'seed' } }
    const cleared = {}
    const nulled = { meta: { label: null } }
    const { sink: clearedSink, entries: clearedEntries } = createCollectingSink()
    walkOverlayChanges(base, cleared, nullablePolicy.policy, clearedSink, { touched: 'all' })
    expect(clearedEntries).toHaveLength(1)
    const { sink: nullSink, entries: nullEntries } = createCollectingSink()
    walkOverlayChanges(base, nulled, nullablePolicy.policy, nullSink, { touched: 'all' })
    expect(nullEntries).toHaveLength(1)
    expect(nullEntries[0]).toMatchObject({ path: 'meta.label', campaignValue: null })
  })

  it('folds nested row edits into one changed row entry', () => {
    const effective = {
      ...seed,
      traits: [{ id: 'keen-sight', name: 'Sight', note: 'x' }],
    }
    const { sink, entries } = createCollectingSink()
    walkOverlayChanges(seed, effective, policy, sink, { touched: 'all' })
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      unit: 'row',
      kind: 'changed',
      path: 'traits',
      rowId: 'keen-sight',
    })
    if (entries[0]?.unit !== 'row' || entries[0].kind !== 'changed') throw new Error('expected row')
    expect(entries[0].fieldChanges?.length).toBeGreaterThan(0)
  })

  it('emits add, remove, and authored order without reorder on add/remove only', () => {
    const addOnly = {
      ...seed,
      traits: [...seed.traits, { id: 'extra', name: 'Extra' }],
    }
    const addOnlyWalk = createCollectingSink()
    walkOverlayChanges(seed, addOnly, policy, addOnlyWalk.sink, { touched: 'all' })
    expect(addOnlyWalk.entries.some((e) => e.unit === 'order')).toBe(false)
    expect(addOnlyWalk.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ unit: 'row', kind: 'added', path: 'traits', rowId: 'extra' }),
      ]),
    )

    const removeOnly = { ...seed, traits: [] }
    const removeWalk = createCollectingSink()
    walkOverlayChanges(seed, removeOnly, policy, removeWalk.sink, { touched: 'all' })
    expect(removeWalk.entries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          unit: 'row',
          kind: 'removed',
          path: 'traits',
          rowId: 'keen-sight',
        }),
      ]),
    )

    const reordered = {
      ...seed,
      traits: [{ id: 'extra', name: 'Extra' }, ...seed.traits],
    }
    const { effective, stored } = roundTripEffective(seed, reordered, policy)
    const reorderedWalk = createCollectingSink()
    walkOverlayChanges(seed, effective, policy, reorderedWalk.sink, { touched: stored })
    expect(reorderedWalk.entries.some((e) => e.unit === 'order')).toBe(true)

    const traitWalkSeed = {
      ...MONSTER_TEST_BODY,
      name: 'Add remove summary',
      traits: [{ id: 'alpha', name: 'Alpha' }],
    }
    const monsterPolicy = overlayPolicyForParticipant('monsters', 'publish')
    const diagnostics = { identityConflicts: [], orphanedSeedOverrides: [] }

    const addDraft = {
      ...traitWalkSeed,
      traits: [...traitWalkSeed.traits, { id: 'extra', name: 'Extra' }],
    }
    const { effective: addEffective, stored: addStored } = roundTripEffective(
      traitWalkSeed,
      addDraft,
      monsterPolicy,
    )
    const addEntries = walkEntries(traitWalkSeed, addEffective, monsterPolicy, addStored)
    expect(addEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ unit: 'row', kind: 'added', path: 'traits', rowId: 'extra' }),
      ]),
    )
    const addSummary = resolveSystemOverlayChangeSummary({
      participantId: 'monsters',
      seed: traitWalkSeed,
      effective: addEffective,
      stored: addStored,
      diagnostics,
    })
    expect(addSummary.counts?.addedItemCount).toBe(1)
    expect(addSummary.counts?.removedItemCount).toBe(0)
    expect(addSummary.counts?.totalCount).toBe(addEntries.length)

    const removeEffective = { ...traitWalkSeed, traits: [] }
    const removeEntries = walkEntries(traitWalkSeed, removeEffective, monsterPolicy, 'all')
    expect(removeEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ unit: 'row', kind: 'removed', path: 'traits', rowId: 'alpha' }),
      ]),
    )
    const removeSummary = resolveSystemOverlayChangeSummary({
      participantId: 'monsters',
      seed: traitWalkSeed,
      effective: removeEffective,
      stored: { version: 1, revision: 0 },
      touched: 'all',
      diagnostics,
    })
    expect(removeSummary.counts?.removedItemCount).toBe(1)
    expect(removeSummary.counts?.addedItemCount).toBe(0)
    expect(removeSummary.counts?.totalCount).toBe(removeEntries.length)
  })

  it('never emits order entries for immaterial identity collections', () => {
    const immaterialSchema = z.object({
      name: z.string(),
      grants: overlayImmaterialIdRows(z.object({ id: z.string().min(1), label: z.string() })),
    })
    const immaterialPolicy = compileOverlayPolicy(immaterialSchema)
    if (!immaterialPolicy.ok) throw new Error('compile failed')
    const base = { name: 'A', grants: [{ id: 'g1', label: 'One' }] }
    const shuffled = { name: 'A', grants: [{ id: 'g1', label: 'Two' }] }
    const { sink, entries } = createCollectingSink()
    walkOverlayChanges(base, shuffled, immaterialPolicy.policy, sink, { touched: 'all' })
    expect(entries.some((e) => e.unit === 'order')).toBe(false)
  })

  it('produces identical pruned and unpruned change sets for touched overlays', () => {
    const effective = { ...seed, name: 'Patched' }
    const { effective: resolvedEffective, stored } = roundTripEffective(seed, effective, policy)
    const collect = (touched: typeof stored | 'all') => {
      const collected = createCollectingSink()
      walkOverlayChanges(seed, resolvedEffective, policy, collected.sink, { touched })
      return collected.entries
    }
    const pruned = {
      ok: true as const,
      changeSet: {
        entries: collect(stored),
        diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
      },
    }
    const unpruned = {
      ok: true as const,
      changeSet: {
        entries: collect('all'),
        diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
      },
    }
    expect(pruned.ok && unpruned.ok).toBe(true)
    if (!pruned.ok || !unpruned.ok) return
    expect(pruned.changeSet.entries).toEqual(unpruned.changeSet.entries)
  })

  it('marks id-less seed rows as unresolved', () => {
    const badSeed = { name: 'X', tags: [], traits: [{ name: 'No id' }] }
    expect(() =>
      walkOverlayChanges(badSeed, badSeed, policy, createCollectingSink().sink, { touched: 'all' }),
    ).toThrow(/usable id/)
  })

  it('emits one value entry for a union field change', () => {
    const spellPolicy = overlayPolicyForParticipant('spells', 'publish')
    const base = { ...SPELL_PILOT_BODY }
    const edited = {
      ...base,
      duration: { kind: 'timed', value: 1, unit: 'minute', concentration: false, upTo: false },
    }
    const entries = walkEntries(base, edited, spellPolicy, 'all')
    expect(entries).toEqual([
      expect.objectContaining({
        unit: 'value',
        kind: 'changed',
        path: 'duration',
      }),
    ])
    expect(entries).toHaveLength(1)
  })

  it('treats a value list as a single value change unit', () => {
    const classPolicy = overlayPolicyForParticipant('classes', 'publish')
    const base = { ...CLASS_PILOT_BODY }
    const edited = { ...base, primaryAbilities: ['str', 'dex'] }
    const entries = walkEntries(base, edited, classPolicy, 'all')
    expect(entries).toEqual([
      expect.objectContaining({
        unit: 'value',
        path: 'primaryAbilities',
        seedValue: ['str'],
        campaignValue: ['str', 'dex'],
      }),
    ])
  })

  it('emits one value entry for an atomic prerequisite tree', () => {
    const featPolicy = overlayPolicyForParticipant('feats', 'publish')
    const base = {
      name: 'Grappler',
      category: 'general',
      repeatable: { allowed: false },
      prerequisite: FEAT_PREREQUISITE_SEED,
    }
    const edited = {
      ...base,
      prerequisite: {
        kind: 'all',
        requirements: [{ kind: 'minLevel', level: 6 }],
      },
    }
    const entries = walkEntries(base, edited, featPolicy, 'all')
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({ unit: 'value', path: 'prerequisite' })
  })

  it('folds deep nested identity edits under the collection row', () => {
    const monsterSeed = {
      ...MONSTER_TEST_BODY,
      name: 'Caster',
      actions: [SPELLCASTING_ACTION],
    }
    const monsterPolicy = overlayPolicyForParticipant('monsters', 'publish')
    const spellRow = SPELLCASTING_ACTION.spells[0]
    const editedAction = {
      ...SPELLCASTING_ACTION,
      spells: spellRow
        ? [
            {
              ...spellRow,
              limitedUse: {
                kind: 'uses',
                count: { kind: 'fixed', value: 3 },
                recovery: { minimumRest: 'long' },
              },
            },
          ]
        : [],
    }
    const draft = { ...monsterSeed, actions: [editedAction] }
    const { effective, stored } = roundTripEffective(monsterSeed, draft, monsterPolicy)
    const entries = walkEntries(monsterSeed, effective, monsterPolicy, stored)
    expect(
      entries.some((e) => e.unit === 'row' && e.path === 'actions' && e.rowId === 'spellcasting'),
    ).toBe(true)
    expect(entries.some((e) => e.unit === 'value' && e.path === 'actions')).toBe(false)
  })

  it('assigns distinct top-level keys for the same row id under different parents', () => {
    const dualCollectionSchema = z.object({
      name: z.string(),
      first: overlayRestoreIdRows(traitRowSchema),
      second: overlayRestoreIdRows(traitRowSchema),
    })
    const dualPolicy = compileOverlayPolicy(dualCollectionSchema)
    if (!dualPolicy.ok) throw new Error('policy compile failed')
    const base = {
      name: 'Dual',
      first: [{ id: 'shared-id', name: 'First' }],
      second: [{ id: 'shared-id', name: 'Second' }],
    }
    const edited = {
      ...base,
      first: [{ id: 'shared-id', name: 'First (edited)' }],
      second: [{ id: 'shared-id', name: 'Second (edited)' }],
    }
    const entries = walkEntries(base, edited, dualPolicy.policy, 'all')
    expect(entries).toHaveLength(2)
    expectUniqueEntryKeys(entries)
    expect(entries.map((e) => (e.unit === 'row' ? e.path : ''))).toEqual(
      expect.arrayContaining(['first', 'second']),
    )
  })
})

describe('resolveSystemOverlayChanges summary contract', () => {
  it('matches counting sink and summarizeOverlayChanges', () => {
    const monsterSeed = { ...MONSTER_TEST_BODY, name: 'Monster pilot' }
    const draft = { ...monsterSeed, name: 'Monster pilot (custom)' }
    const monsterPolicy = overlayPolicyForParticipant('monsters', 'publish')
    const { effective, stored } = roundTripEffective(monsterSeed, draft, monsterPolicy)
    const input = {
      participantId: 'monsters' as const,
      seed: monsterSeed,
      effective,
      stored,
      diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
      touched: stored,
    }
    const resolved = resolveSystemOverlayChanges(input)
    expect(resolved.ok).toBe(true)
    if (!resolved.ok) return
    const summary = resolveSystemOverlayChangeSummary(input)
    const counted = summarizeOverlayChanges(resolved.changeSet)
    expect(summary.counts).toEqual(counted)
    expect(summary.counts?.totalCount).toBe(resolved.changeSet.entries.length)
    expect(summarizeOverlayChangeEntries(resolved.changeSet.entries)).toEqual(counted)
  })

  it('reports hasDiagnostics without inflating counts', () => {
    const monsterSeed = { ...MONSTER_TEST_BODY, name: 'Diag monster' }
    const diagnostics = {
      identityConflicts: ['trait-conflict'],
      orphanedSeedOverrides: ['orphan-override'],
    }
    for (const resolver of [
      () =>
        resolveSystemOverlayChangeSummary({
          participantId: 'monsters',
          seed: monsterSeed,
          effective: monsterSeed,
          stored: { version: 1, revision: 0 },
          diagnostics,
        }),
      () => {
        const resolved = resolveSystemOverlayChanges({
          participantId: 'monsters',
          seed: monsterSeed,
          effective: monsterSeed,
          stored: { version: 1, revision: 0 },
          diagnostics,
        })
        expect(resolved.ok).toBe(true)
        return resolved.ok ? resolved.summary : null
      },
    ]) {
      const summary = resolver()
      if (!summary) continue
      expect(summary.state).toBe('unmodified')
      expect(summary.hasDiagnostics).toBe(true)
      expect(summary.counts?.totalCount).toBe(0)
    }
    const resolved = resolveSystemOverlayChanges({
      participantId: 'monsters',
      seed: monsterSeed,
      effective: monsterSeed,
      stored: { version: 1, revision: 0 },
      diagnostics,
    })
    expect(resolved.ok).toBe(true)
    if (resolved.ok) {
      expect(resolved.changeSet.entries).toHaveLength(0)
    }
  })

  it('returns ok false with unresolved summary when seed rows lack ids', () => {
    const monsterSeed = {
      ...MONSTER_TEST_BODY,
      traits: [{ name: 'Trait without id' }],
    }
    const result = resolveSystemOverlayChanges({
      participantId: 'monsters',
      seed: monsterSeed,
      effective: monsterSeed,
      stored: { version: 1, revision: 0 },
      touched: 'all',
      diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
    })
    expect(result.ok).toBe(false)
    expect(result.summary.state).toBe('unresolved')
    expect(result.summary.counts).toBeNull()
  })

  it('separates persisted no-op from clean row via storedPatch', () => {
    const monsterSeed = { ...MONSTER_TEST_BODY, name: 'No-op monster' }
    const noop = resolveSystemOverlayChangeSummary({
      participantId: 'monsters',
      seed: monsterSeed,
      effective: monsterSeed,
      stored: { version: 1, revision: 1, restore: ['name'] },
      diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
    })
    expect(noop.storedPatch).toBe('present')
    expect(noop.state).toBe('unmodified')
    const clean = resolveSystemOverlayChangeSummary({
      participantId: 'monsters',
      seed: monsterSeed,
      effective: monsterSeed,
      stored: null,
      diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
    })
    expect(clean.storedPatch).toBe('none')
  })

  it('treats a fully reverted scalar edit as unmodified with stored patch present', () => {
    const monsterSeed = { ...MONSTER_TEST_BODY, name: 'Revert monster' }
    const monsterPolicy = overlayPolicyForParticipant('monsters', 'publish')
    const draft = { ...monsterSeed, name: 'Revert monster (edited)' }
    const { effective: editedEffective } = roundTripEffective(monsterSeed, draft, monsterPolicy)
    const { effective: revertedEffective, stored } = roundTripEffective(
      monsterSeed,
      monsterSeed,
      monsterPolicy,
      editedEffective,
    )
    expect(revertedEffective.name).toBe(monsterSeed.name)
    const summary = resolveSystemOverlayChangeSummary({
      participantId: 'monsters',
      seed: monsterSeed,
      effective: revertedEffective,
      stored,
      diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
    })
    expect(summary.state).toBe('unmodified')
    expect(summary.storedPatch).toBe('present')
  })
})

describe('intent oracle', () => {
  it('has an empty change set exactly when overlay intent is empty', () => {
    const scenarios = [
      seed,
      { ...seed, name: 'Edited' },
      { ...seed, traits: [...seed.traits, { id: 'new', name: 'New' }] },
    ]
    for (const draft of scenarios) {
      const intent = buildSystemOverlayIntent({
        policy,
        catalogSeed: seed,
        baseline: seed,
        draft,
      })
      const { effective, stored } = roundTripEffective(seed, draft, policy)
      const entries = walkEntries(seed, effective, policy, stored)
      if (isEmptyIntent(intent)) {
        expect(entries).toHaveLength(0)
      } else {
        expect(entries.length).toBeGreaterThan(0)
      }
    }
  })

  it.each(systemOverlayParticipants.map((p) => [p.id] as const))(
    '%s empty intent matches empty effective change entries',
    (participantId) => {
      const seedBody = participantSeed(participantId)
      const policyNode = participantPolicy(participantId)

      const noopIntent = buildSystemOverlayIntent({
        policy: policyNode,
        catalogSeed: seedBody,
        baseline: seedBody,
        draft: seedBody,
      })
      const { effective: noopEffective, stored: noopStored } = roundTripEffective(
        seedBody,
        seedBody,
        policyNode,
      )
      const noopEntries = walkEntries(seedBody, noopEffective, policyNode, noopStored)
      expect(isEmptyIntent(noopIntent)).toBe(true)
      expect(noopEntries).toHaveLength(0)

      const editDraft = representativeParticipantDraft(participantId, seedBody)
      const editIntent = buildSystemOverlayIntent({
        policy: policyNode,
        catalogSeed: seedBody,
        baseline: seedBody,
        draft: editDraft,
      })
      const { effective: editEffective, stored: editStored } = roundTripEffective(
        seedBody,
        editDraft,
        policyNode,
      )
      const editEntries = walkEntries(seedBody, editEffective, policyNode, editStored)
      expect(isEmptyIntent(editIntent)).toBe(false)
      expect(editEntries.length).toBeGreaterThan(0)
    },
  )
})

const testDir = dirname(fileURLToPath(import.meta.url))
const walkSource = readFileSync(join(testDir, '../walk.ts'), 'utf8')

describe('deep pilots', () => {
  it('class feature and starting equipment edits count as changedItemCount', () => {
    const classSeed = { ...CLASS_PILOT_BODY }
    const classPolicy = overlayPolicyForParticipant('classes', 'publish')
    const draft = {
      ...classSeed,
      features: classSeed.features.map((feature, index) =>
        index === 0 ? { ...feature, name: 'Second Wind (custom)' } : feature,
      ),
      characterCreation: {
        ...classSeed.characterCreation,
        startingEquipment: {
          ...classSeed.characterCreation.startingEquipment,
          options: classSeed.characterCreation.startingEquipment.options.map((option, index) =>
            index === 0 ? { ...option, label: 'Custom loadout' } : option,
          ),
        },
      },
    }
    const { effective, stored } = roundTripEffective(classSeed, draft, classPolicy)
    const resolved = resolveSystemOverlayChanges({
      participantId: 'classes',
      seed: classSeed,
      effective,
      stored,
      diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
    })
    expect(resolved.ok).toBe(true)
    if (!resolved.ok) return
    expect(resolved.summary.counts?.changedItemCount).toBeGreaterThan(0)
    expect(resolved.summary.counts?.changedValueCount).toBe(0)
    expect(resolved.summary.counts?.totalCount).toBe(resolved.changeSet.entries.length)
    expectUniqueEntryKeys(resolved.changeSet.entries)
  })

  it('spell table and resolution effect edits count as changedItemCount', () => {
    const spellSeed = { ...SPELL_PILOT_BODY }
    const spellPolicy = overlayPolicyForParticipant('spells', 'publish')
    const draft = {
      ...spellSeed,
      duration: { kind: 'timed', value: 1, unit: 'round', concentration: false, upTo: false },
      resolution: {
        ...spellSeed.resolution,
        effects: spellSeed.resolution.effects.map((effect, index) =>
          index === 0 ? { ...effect, damageType: 'psychic' } : effect,
        ),
      },
      tables: spellSeed.tables?.map((table, index) =>
        index === 0
          ? {
              ...table,
              rows: table.rows.map((row, rowIndex) =>
                rowIndex === 0 ? { ...row, cells: { ...row.cells, species: 'Custom' } } : row,
              ),
            }
          : table,
      ),
    }
    const { effective, stored } = roundTripEffective(spellSeed, draft, spellPolicy)
    const resolved = resolveSystemOverlayChanges({
      participantId: 'spells',
      seed: spellSeed,
      effective,
      stored,
      diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
    })
    expect(resolved.ok).toBe(true)
    if (!resolved.ok) return
    const valuePaths = resolved.changeSet.entries
      .filter((e) => e.unit === 'value')
      .map((e) => e.path)
    expect(valuePaths).toContain('duration')
    expect(resolved.summary.counts?.changedItemCount).toBeGreaterThan(0)
    expect(resolved.summary.counts?.changedValueCount).toBeGreaterThanOrEqual(1)
    expect(resolved.summary.counts?.totalCount).toBe(resolved.changeSet.entries.length)
  })

  it('monster action row edits count as changedItemCount', () => {
    const monsterSeed = {
      ...MONSTER_TEST_BODY,
      name: 'Deep monster',
      actions: [BITE_ACTION],
    }
    const draft = {
      ...monsterSeed,
      actions: [{ ...BITE_ACTION, name: 'Chomp' }],
    }
    const monsterPolicy = overlayPolicyForParticipant('monsters', 'publish')
    const { effective, stored } = roundTripEffective(monsterSeed, draft, monsterPolicy)
    const resolved = resolveSystemOverlayChanges({
      participantId: 'monsters',
      seed: monsterSeed,
      effective,
      stored,
      diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
    })
    expect(resolved.ok).toBe(true)
    if (!resolved.ok) return
    expect(resolved.summary.counts?.changedItemCount).toBe(1)
    expect(resolved.summary.counts?.changedValueCount).toBe(0)
    expect(resolved.summary.counts?.totalCount).toBe(resolved.changeSet.entries.length)
  })

  it('authored reorder edits count under reorderedListCount', () => {
    const monsterSeed = {
      ...MONSTER_TEST_BODY,
      name: 'Reorder monster',
      traits: [{ id: 'alpha', name: 'Alpha' }],
    }
    const monsterPolicy = overlayPolicyForParticipant('monsters', 'publish')
    const reorderedTraits = {
      ...monsterSeed,
      traits: [{ id: 'extra', name: 'Extra' }, ...monsterSeed.traits],
    }
    const { effective, stored } = roundTripEffective(monsterSeed, reorderedTraits, monsterPolicy)
    const resolved = resolveSystemOverlayChanges({
      participantId: 'monsters',
      seed: monsterSeed,
      effective,
      stored,
      diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
    })
    expect(resolved.ok).toBe(true)
    if (!resolved.ok) return
    expect(resolved.summary.counts?.reorderedListCount).toBe(1)
    expect(resolved.summary.counts?.totalCount).toBe(resolved.changeSet.entries.length)
  })
})

describe('participant coverage', () => {
  it('walker source has no participant-specific branches', () => {
    for (const participant of systemOverlayParticipants) {
      expect(walkSource.includes(`'${participant.id}'`)).toBe(false)
      expect(walkSource.includes(`"${participant.id}"`)).toBe(false)
    }
  })

  it.each(systemOverlayParticipants.map((p) => [p.id] as const))(
    '%s pruned and unpruned summaries match for a representative edit fixture',
    (participantId) => {
      const seedBody = participantSeed(participantId)
      const draft = representativeParticipantDraft(participantId, seedBody)
      const policyNode = participantPolicy(participantId)
      const { effective, stored } = roundTripEffective(seedBody, draft, policyNode)
      const baseInput = {
        participantId,
        seed: seedBody,
        effective,
        stored,
        diagnostics: { identityConflicts: [], orphanedSeedOverrides: [] },
      }
      const pruned = resolveSystemOverlayChangeSummary({ ...baseInput, touched: stored })
      const unpruned = resolveSystemOverlayChangeSummary({ ...baseInput, touched: 'all' })
      expect(pruned).toEqual(unpruned)

      const prunedEntries = resolveEntries(baseInput, stored)
      const unprunedEntries = resolveEntries(baseInput, 'all')
      expect(prunedEntries).toEqual(unprunedEntries)
      expectUniqueEntryKeys(unprunedEntries)
    },
  )
})

function participantSeed(participantId: SystemOverlayParticipantId): Record<string, unknown> {
  switch (participantId) {
    case 'monsters':
      return { ...MONSTER_TEST_BODY, name: 'Monster pilot' }
    case 'classes':
      return { ...CLASS_PILOT_BODY }
    case 'spells':
      return { ...SPELL_PILOT_BODY }
    case 'species':
      return {
        name: 'Pilot Species',
        creatureType: 'humanoid',
        sizes: ['medium'],
        movement: { walk: 30 },
        traits: [
          {
            kind: 'custom',
            id: 'pilot-trait',
            name: 'Pilot Trait',
            description: '<p>Species trait pilot.</p>',
          },
        ],
      }
    case 'subclasses':
      return {
        name: 'Pilot Subclass',
        classId: 'class:pilot',
        features: [],
      }
    case 'equipment':
      return { kind: 'adventuring_gear', name: 'Pilot Gear' }
    case 'feats':
      return {
        name: 'Grappler',
        category: 'general',
        repeatable: { allowed: false },
        prerequisite: FEAT_PREREQUISITE_SEED,
      }
    case 'skill-proficiencies':
      return { name: 'Pilot Skill', ability: 'dex' }
    default:
      return { name: 'Pilot' }
  }
}
