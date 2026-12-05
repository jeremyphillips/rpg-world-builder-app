import { describe, expect, it } from 'vitest'

import { hasContentFormPreview } from './content-form-preview.types'
import type { AnyContentFormDef } from '../registry/content-form-registry'
import { contentFormRegistry } from '../validation/content-form-test-registry'

describe('ContentFormDef preview coverage', () => {
  const previewEntries = (Object.values(contentFormRegistry) as AnyContentFormDef[]).filter((def) =>
    hasContentFormPreview(def),
  )

  it('registers at least the class projection', () => {
    expect(previewEntries.map((def) => def.routeKey)).toContain('classes')
  })

  it.each(previewEntries)('$routeKey buildSections keys match buildTabs ids', (def) => {
    const ctx = {
      campaignId: 'camp_1',
      mode: 'create' as const,
      entityCatalogLayer: 'homebrew' as const,
    }
    const tabs = def.buildTabs?.(ctx) ?? []
    const values = { ...def.createDefaultValues, name: '' }
    const sections = def.preview!.buildSections(values, ctx)

    expect(Object.keys(sections).sort()).toEqual([...tabs.map((tab) => tab.id)].sort())
  })

  it.each(previewEntries)(
    '$routeKey preview builds identity and sections from create defaults without throwing',
    (def) => {
      const ctx = {
        campaignId: 'camp_1',
        mode: 'create' as const,
        entityCatalogLayer: 'homebrew' as const,
      }
      const values = { ...def.createDefaultValues, name: '' }

      expect(() => def.preview!.buildIdentity(values, ctx)).not.toThrow()
      expect(() => def.preview!.buildSections(values, ctx)).not.toThrow()
    },
  )
})
