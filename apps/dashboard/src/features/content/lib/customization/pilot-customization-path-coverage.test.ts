import { describe, expect, it } from 'vitest'

import { classFormDef } from '../../classes/lib/class-form-def'
import { buildClassTabs } from '../../classes/lib/class-form-fields'
import { monsterFormDef } from '../../monsters/lib/form/monster-form-def'
import { buildMonsterTabs } from '../../monsters/lib/form/monster-form-fields'
import { spellFormDef } from '../../spells/lib/spell-form-def'
import { buildSpellTabs } from '../../spells/lib/spell-form-fields'
import { makeContentFormCtx } from '../fixtures/content-form-ctx'
import { augmentTabsWithHoistedName } from '../forms/shells/layout/content-schema-form-tabs.lib'
import {
  collectCustomizationCoveragePaths,
  listUnownedCustomizationPaths,
} from './customization-path-coverage.lib'
import { isMonsterCustomizationCoveragePath } from './__tests__/monster-customization-path-filter.lib'

const BASICS_PATH_OWNERS = { name: 'basics', media: 'basics' } as const

const pilotDefs = [
  {
    label: 'classes',
    def: classFormDef,
    buildTabs: buildClassTabs,
    ctx: makeContentFormCtx(),
    pathFilter: undefined as ((path: string) => boolean) | undefined,
    pathOwners: BASICS_PATH_OWNERS,
  },
  {
    label: 'spells',
    def: spellFormDef,
    buildTabs: buildSpellTabs,
    ctx: makeContentFormCtx(),
    pathFilter: undefined,
    pathOwners: BASICS_PATH_OWNERS,
  },
  {
    label: 'monsters',
    def: monsterFormDef,
    buildTabs: buildMonsterTabs,
    ctx: makeContentFormCtx({
      equipmentCatalogStatus: 'ready',
      equipmentCatalogById: new Map(),
      skillCatalogStatus: 'ready',
    }),
    pathFilter: isMonsterCustomizationCoveragePath,
    pathOwners: monsterFormDef.customization?.pathOwners,
  },
] as const

describe.each(pilotDefs)(
  'pilot customization path coverage ($label)',
  ({ label, def, buildTabs, ctx, pathFilter, pathOwners }) => {
    it('declares explicit header pathOwners on the form def', () => {
      expect(def.customization?.pathOwners).toEqual(pathOwners)
    })

    it('owns every overlay-relevant tab prefix and pathOwner key without tab fallback', () => {
      const tabs = augmentTabsWithHoistedName(buildTabs(ctx), def.nameField(ctx))
      const paths = collectCustomizationCoveragePaths(tabs, def.customization?.pathOwners, {
        includeNestedChildSuffix: true,
        filter: pathFilter,
      })

      const unowned = listUnownedCustomizationPaths(paths, tabs, def.customization?.pathOwners)

      expect(
        unowned,
        `${label}: unowned customization paths (no automatic tab fallback):\n${unowned.join('\n')}`,
      ).toEqual([])
    })
  },
)
