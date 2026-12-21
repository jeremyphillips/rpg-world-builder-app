import { joinStatBlockProseDocument, type ClassFeature } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { featureToFormRow } from '../classes/lib/class-feature-form-fields'
import { resolveFacing } from './resolve-facing'

describe('class subclass choice facing', () => {
  it.each(['Fighter', 'Wizard'])(
    'uses the current %s name in draft and persisted rules',
    (className) => {
      const feature: ClassFeature = {
        id: 'subclass',
        kind: 'subclass-choice',
        name: `${className} Subclass`,
        level: 3,
      }
      const host = { className, rulesetId: 'srd-cc-5.2.1' as const }
      const persisted = resolveFacing({
        domain: 'classFeature',
        source: 'persisted',
        feature,
        host,
      })
      const draft = resolveFacing({
        domain: 'classFeature',
        source: 'draft',
        row: featureToFormRow(feature),
        host,
      })

      expect(draft).toEqual(persisted)
      expect(persisted.status).toBe('ready')
      if (persisted.status !== 'ready') return

      expect(persisted.document.heading).toBe('Subclass Choice')
      const block = persisted.document.blocks[0]
      expect(block?.kind).toBe('rules')
      if (block?.kind !== 'rules') return

      expect(joinStatBlockProseDocument(block.document)).toBe(
        `You gain a ${className} subclass of your choice. A subclass is a specialization that grants you features at certain ${className} levels. For the rest of your career, you gain each of your subclass’s features that are of your ${className} level or lower.`,
      )
    },
  )
})
