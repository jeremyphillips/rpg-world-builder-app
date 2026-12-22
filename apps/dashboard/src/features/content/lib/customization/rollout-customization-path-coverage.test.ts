import type { OverlayChangeSet } from '@rpg/contracts'
import { describe, expect, it, vi } from 'vitest'

import { featFormDef } from '../../feats/lib/feat-form-def'
import { equipmentFormDef } from '../../equipment/lib/equipment-form-def'
import { skillProficiencyFormDef } from '../../skill-proficiencies/lib/skill-proficiency-form-def'
import { speciesFormDef } from '../../species/lib/species-form-def'
import { buildSpeciesTabs } from '../../species/lib/species-form-fields'
import { makeContentFormCtx } from '../fixtures/content-form-ctx'
import { augmentTabsWithHoistedName } from '../forms/shells/layout/content-schema-form-tabs.lib'
import { CUSTOMIZATION_UNOWNED_SECTION_ID } from './customization.types'
import {
  collectCustomizationCoveragePaths,
  collectTablessCustomizationCoveragePaths,
  listUnownedCustomizationPaths,
} from './customization-path-coverage.lib'
import { resolveCustomizationSections } from './resolve-customization-sections'

const BASICS_PATH_OWNERS = { name: 'basics', media: 'basics' } as const

const emptyDiagnostics: OverlayChangeSet['diagnostics'] = {
  identityConflicts: [],
  orphanedSeedOverrides: [],
}

function buildValueChangeSet(paths: readonly string[]): OverlayChangeSet {
  return {
    entries: paths.map((path, index) => ({
      key: `rollout-${index}`,
      unit: 'value' as const,
      kind: 'changed' as const,
      path,
      seedValue: 'seed',
      campaignValue: 'campaign',
    })),
    diagnostics: emptyDiagnostics,
  }
}

describe('rollout customization path coverage (species)', () => {
  const ctx = makeContentFormCtx()

  it('declares explicit header pathOwners on the form def', () => {
    expect(speciesFormDef.customization?.pathOwners).toEqual(BASICS_PATH_OWNERS)
  })

  it('owns every overlay-relevant tab prefix and pathOwner key without tab fallback', () => {
    const tabs = augmentTabsWithHoistedName(buildSpeciesTabs(ctx), speciesFormDef.nameField(ctx))
    const paths = collectCustomizationCoveragePaths(
      tabs,
      speciesFormDef.customization?.pathOwners,
      {
        includeNestedChildSuffix: true,
      },
    )

    const unowned = listUnownedCustomizationPaths(
      paths,
      tabs,
      speciesFormDef.customization?.pathOwners,
    )

    expect(
      unowned,
      `species: unowned customization paths (no automatic tab fallback):\n${unowned.join('\n')}`,
    ).toEqual([])
  })
})

const tablessRolloutDefs = [
  { label: 'feats', def: featFormDef },
  { label: 'equipment', def: equipmentFormDef },
  { label: 'skill-proficiencies', def: skillProficiencyFormDef },
] as const

describe.each(tablessRolloutDefs)(
  'rollout customization path coverage ($label, tabless)',
  ({ label: _label, def }) => {
    const ctx = makeContentFormCtx()

    it('has no tabs or explicit pathOwners', () => {
      expect(def.buildTabs).toBeUndefined()
      expect(def.customization?.pathOwners).toBeUndefined()
    })

    it('resolves every indexed field path into the flat entries section without an unowned bucket', () => {
      const paths = collectTablessCustomizationCoveragePaths(def, ctx)
      expect(paths.length).toBeGreaterThan(0)

      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const sections = resolveCustomizationSections(def, ctx, buildValueChangeSet(paths))

      expect(sections.map((section) => section.sectionId)).not.toContain(
        CUSTOMIZATION_UNOWNED_SECTION_ID,
      )
      expect(sections).toHaveLength(1)
      expect(sections[0]?.sectionId).toBe('entries')
      expect(sections[0]?.title).toBeUndefined()
      expect(sections[0]?.count).toBe(paths.length)
      expect(errorSpy).not.toHaveBeenCalled()
      errorSpy.mockRestore()
    })
  },
)
