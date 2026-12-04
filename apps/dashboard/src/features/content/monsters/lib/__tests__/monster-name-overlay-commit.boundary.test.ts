import { describe, expect, it, vi } from 'vitest'
import type { UseFormReturn } from 'react-hook-form'
import { getMonsterBySlug } from '@rpg/catalog/monsters'
import { collectTabbedFormResolverItems } from '@rpg/ui/form'

import { makeContentFormCtx, TEST_CAMPAIGN_ID } from '../../../lib/fixtures/content-form-ctx'
import { augmentTabsWithHoistedName } from '../../../lib/forms/shells/layout/content-schema-form-tabs.lib'
import { loadContentEditFormState } from '../../../lib/forms/shells/edit/content-edit-load'
import { runContentFormCommitPipeline } from '../../../lib/forms/shells/submit/pipeline/content-form-commit-pipeline.lib'
import { prepareSerializedContentFormWrite } from '../../../lib/forms/shells/submit/pipeline/prepare-serialized-content-form-write.lib'
import { buildMonsterTabs } from '../form/monster-form-fields'
import { monsterFormDef } from '../form/monster-form-def'
import type { MonsterFormValues } from '../form/monster-form-values'
import { pickMonster } from '@/test/fixtures/pick'

const RULESET_ID = 'srd-cc-5.2.1'

function loadNameOverlayFixture(slug: 'hell-hound' | 'mage' | 'knight') {
  const catalog = getMonsterBySlug(RULESET_ID, slug)
  expect(catalog).toBeDefined()
  const skillCatalogBySlug = new Map(
    (catalog!.proficiencies?.skills ?? []).flatMap((row) => {
      if (!row.skill) return []
      return [
        [
          row.skill,
          {
            id: `${RULESET_ID}:${row.skill}`,
            slug: row.skill,
            rulesetId: RULESET_ID,
            catalogLayer: 'system',
            campaignId: null,
            status: 'published',
          },
        ] as const,
      ]
    }),
  )
  const entity = {
    ...catalog!,
    catalogLayer: 'system' as const,
    status: 'published' as const,
    overlayRevision: 0,
    seedRowIdsByPath: {
      traits: catalog!.traits?.map((trait) => trait.id) ?? [],
      actions: catalog!.actions?.map((row) => row.id) ?? [],
    },
  }
  const optionsCtx = makeContentFormCtx({
    equipmentCatalogStatus: 'ready',
    equipmentCatalogById: new Map(),
    skillCatalogStatus: 'ready',
    skillCatalogBySlug: skillCatalogBySlug as never,
    spellCatalogStatus: 'ready',
    spellCatalogById: new Map(),
    rulesetId: RULESET_ID,
  })
  const loaded = loadContentEditFormState({
    def: monsterFormDef,
    entity,
    optionsCtx,
    campaignId: TEST_CAMPAIGN_ID,
    entityId: entity.id,
    armorClassRules: optionsCtx.armorClassRules,
  })
  const tabs = augmentTabsWithHoistedName(
    buildMonsterTabs(loaded.layoutCtx),
    monsterFormDef.nameField(loaded.layoutCtx),
  )
  const resolverFields = collectTabbedFormResolverItems(tabs)
  const authoringValues = {
    ...(loaded.defaultValues as MonsterFormValues),
    name: `${(loaded.defaultValues as MonsterFormValues).name}x`,
  }
  return { entity, loaded, resolverFields, authoringValues, catalogSeed: pickMonster(slug) }
}

describe('monster name-only overlay commit boundary', () => {
  it('runs commit and prepare for system hell-hound name edit', async () => {
    const slug = 'hell-hound' as const
    const { entity, loaded, resolverFields, authoringValues, catalogSeed } =
      loadNameOverlayFixture(slug)
    const persist = vi.fn()
    const dirtyFields = { name: true }
    const form = {
      getValues: () => authoringValues,
      clearErrors: vi.fn(),
      setError: vi.fn(),
      setValue: vi.fn(),
      formState: { errors: {} },
    } as unknown as UseFormReturn<MonsterFormValues>

    const pipeline = await runContentFormCommitPipeline(
      { values: authoringValues, form: form as never },
      {
        attempt: { stamp: 1, attemptId: 1 },
        readCurrent: () => ({ stamp: 1, attemptId: 1 }),
        formSchema: loaded.schema,
        resolverFields,
        producerSlot: 'draft-action',
        prepareWrite: (values) =>
          prepareSerializedContentFormWrite({
            def: monsterFormDef,
            values,
            form: { formState: { dirtyFields } } as never,
            inputCtx: { entity, armorClassRules: loaded.layoutCtx.armorClassRules },
            validationIntent: loaded.validationIntent,
            operation: 'update',
            rulesetId: RULESET_ID,
            serializeOptions: {
              overlayBaseline: monsterFormDef.normalizeOverlayBody!(
                loaded.defaultValues as MonsterFormValues,
                { entity, armorClassRules: loaded.layoutCtx.armorClassRules },
                loaded.validationIntent,
              ),
              catalogSeed,
              expectedOverlayRevision: entity.overlayRevision ?? 0,
              entityId: entity.id,
              seedRowIdsByPath: entity.seedRowIdsByPath,
            },
          }),
      },
    )

    expect(pipeline, JSON.stringify(pipeline)).toMatchObject({ kind: 'success' })
    if (pipeline.kind !== 'success') return
    const prepared = pipeline.prepared.payload as Record<string, unknown>
    persist(prepared)
    expect(persist).toHaveBeenCalledTimes(1)
    const serialized = JSON.stringify(prepared)
    expect(serialized).toContain('x')
    expect(serialized).toMatch(/"name"/)
  })

  it.each(['mage', 'knight'] as const)(
    'loads movement rows for %s without treating the record as authoring input',
    (slug) => {
      const { authoringValues } = loadNameOverlayFixture(slug)
      expect(Array.isArray(authoringValues.movement)).toBe(true)
      const seed = pickMonster(slug)
      const seedHasFly = seed.movement?.fly !== undefined
      expect(authoringValues.movement?.some((row) => row.mode === 'fly')).toBe(seedHasFly)
    },
  )
})
