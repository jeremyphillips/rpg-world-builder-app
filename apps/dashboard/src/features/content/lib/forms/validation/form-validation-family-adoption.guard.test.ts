import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import {
  FORM_VALIDATION_ADOPTED_FAMILIES,
  type FormValidationAdoptedFamily,
} from './form-validation-adopted-families'

const repoRoot = join(process.cwd(), '../..')

const CONTENT_HUB_PILOT_BEHAVIORAL_PATHS = {
  monsters:
    'apps/dashboard/src/features/content/lib/forms/shells/edit/content-edit-shell-monster-failed-persist.integration.test.tsx',
  spells:
    'apps/dashboard/src/features/content/spells/lib/spell-edit-failed-persist.integration.test.tsx',
  classes:
    'apps/dashboard/src/features/content/classes/lib/class-edit-features-pipeline.integration.test.tsx',
  equipment:
    'apps/dashboard/src/features/content/equipment/lib/equipment-kind-mounted-validation.integration.test.tsx',
} as const

type FamilyInventoryEntry = {
  id: string
  surfaces: readonly string[]
  behavioralTestPaths: readonly string[]
  structuralTestPaths?: readonly string[]
}

export function assertFormValidationFamilyInventoryIntegrity(
  families: readonly FamilyInventoryEntry[],
  options: { repoRoot?: string } = {},
): void {
  const root = options.repoRoot ?? repoRoot

  for (const family of families) {
    const isDeferredQuickNpc = family.id === 'quick-npc'
    if (!isDeferredQuickNpc && family.behavioralTestPaths.length < 1) {
      throw new Error(`${family.id} must declare at least one behavioral test path`)
    }

    if (family.id === 'content-hub') {
      const behavioral = new Set(family.behavioralTestPaths)
      for (const [noun, path] of Object.entries(CONTENT_HUB_PILOT_BEHAVIORAL_PATHS)) {
        if (!behavioral.has(path)) {
          throw new Error(`content-hub missing pilot noun behavioral path for ${noun}: ${path}`)
        }
      }
      const surfaces = family.surfaces.join(' ')
      if (!/monsters|spells|classes|equipment/.test(surfaces)) {
        throw new Error('content-hub must document pilot nouns on surfaces narrative')
      }
      if (!/useContentFormSubmit/.test(surfaces) || !/shell drift/.test(surfaces)) {
        throw new Error(
          'content-hub must note pilot nouns share useContentFormSubmit and are not proven by shell drift alone',
        )
      }
    }

    const structural = family.structuralTestPaths ?? []
    const behavioralSet = new Set(family.behavioralTestPaths)
    for (const path of structural) {
      if (behavioralSet.has(path)) {
        throw new Error(`${family.id} must not list structural path as behavioral proof: ${path}`)
      }
      if (!existsSync(join(root, path))) {
        throw new Error(`missing structural test path for ${family.id}: ${path}`)
      }
    }

    for (const path of family.behavioralTestPaths) {
      if (!existsSync(join(root, path))) {
        throw new Error(`missing behavioral test path for ${family.id}: ${path}`)
      }
    }
  }
}

describe('form validation family adoption guard', () => {
  it('declares behavioral and structural coverage with on-disk paths', () => {
    assertFormValidationFamilyInventoryIntegrity(FORM_VALIDATION_ADOPTED_FAMILIES)
  })

  it('fails when a fixture family omits required behavioral paths', () => {
    const broken: FamilyInventoryEntry[] = [
      {
        id: 'campaign',
        surfaces: ['campaign settings'],
        behavioralTestPaths: [],
      },
    ]

    expect(() => assertFormValidationFamilyInventoryIntegrity(broken)).toThrow(
      /at least one behavioral test path/,
    )
  })

  it('keeps structural paths separate from behavioral proof', () => {
    for (const family of FORM_VALIDATION_ADOPTED_FAMILIES) {
      const structural = family.structuralTestPaths ?? []
      const behavioral = new Set<string>(family.behavioralTestPaths)
      for (const path of structural) {
        expect(behavioral.has(path), `${family.id}: ${path}`).toBe(false)
      }
    }
  })

  it('records quick-npc as deferred without behavioral regression anchors', () => {
    const quickNpc = FORM_VALIDATION_ADOPTED_FAMILIES.find(
      (family): family is FormValidationAdoptedFamily & { id: 'quick-npc' } =>
        family.id === 'quick-npc',
    )
    expect(quickNpc?.behavioralTestPaths).toEqual([])
    expect(quickNpc?.surfaces.join(' ')).toMatch(/FORM_VALIDATION_ADOPTION_ALLOWLIST/)
  })
})
