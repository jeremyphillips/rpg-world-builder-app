import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import '../../../content/mechanical-definition-registrations'
import {
  CONTENT_TRAIT_KINDS,
  contentTraitSchema,
  grantContentTraitSchema,
  type ContentTraitKind,
} from '../../../content/lib/grants/grants'
import { resolveTraitFacing } from '../resolve-trait-facing'
import type { TraitFacingHost } from '../trait-facing-host'
import { defineSenseTemplate } from '../../../content/creature/traits/sense-templates'

const speciesHost: TraitFacingHost = { host: 'species' }

function minimalTraitForKind(kind: ContentTraitKind) {
  switch (kind) {
    case 'custom':
      return contentTraitSchema.parse({
        kind: 'custom',
        id: 'notes',
        name: 'Notes',
        description: '<p>Extra detail.</p>',
      })
    case 'grant':
      return grantContentTraitSchema.parse({
        kind: 'grant',
        id: 'darkvision-grant',
        grantGroups: [
          { grants: [{ id: 'sense-1', kind: 'sense', type: 'darkvision', range: 60 }] },
        ],
      })
    case 'save':
      return contentTraitSchema.parse({
        kind: 'save',
        id: 'breath',
        name: 'Breath',
        resolution: {
          selectionMode: 'targets',
          target: { count: 1, kind: 'creature', proximity: { kind: 'reach' } },
          method: {
            kind: 'saving-throw',
            ability: 'con',
            dcSource: {
              kind: 'ability',
              reference: { kind: 'ability', ability: 'con' },
              proficient: true,
            },
          },
          effects: [
            {
              id: 'd1',
              kind: 'damage',
              roll: { dice: { count: 1, faces: 6 } },
              damageType: 'fire',
            },
          ],
          outcomes: [
            {
              result: 'failed-save',
              effects: [{ kind: 'effect-reference', effectId: 'd1', amount: 'full' }],
            },
            {
              result: 'successful-save',
              effects: [{ kind: 'effect-reference', effectId: 'd1', amount: 'half' }],
            },
          ],
        },
      })
    case 'template':
      return contentTraitSchema.parse({
        kind: 'template',
        id: 'darkvision',
        templateId: defineSenseTemplate('darkvision'),
        config: { range: 60 },
      })
    default: {
      const unsupported: never = kind
      throw new Error('Missing minimal trait fixture', { cause: unsupported })
    }
  }
}

describe('resolveTraitFacing trait kind exhaustiveness', () => {
  it('keeps a minimal fixture for every CONTENT_TRAIT_KINDS member', () => {
    expect(CONTENT_TRAIT_KINDS).toHaveLength(4)
    for (const kind of CONTENT_TRAIT_KINDS) {
      expect(() => minimalTraitForKind(kind)).not.toThrow()
    }
  })

  it('resolves every trait kind without throwing', () => {
    for (const kind of CONTENT_TRAIT_KINDS) {
      const trait = minimalTraitForKind(kind)
      expect(() => resolveTraitFacing(trait, speciesHost)).not.toThrow()
    }
  })

  it('uses a never default for unsupported trait kinds', () => {
    const source = readFileSync(join(import.meta.dirname, '../resolve-trait-facing.ts'), 'utf8')
    expect(source).toMatch(/const unsupported: never = trait/)
  })
})
