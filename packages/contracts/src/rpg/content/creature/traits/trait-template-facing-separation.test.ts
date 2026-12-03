import { describe, expect, it } from 'vitest'

import { contentTraitSchema } from '../../lib/grants/grants'
import { resolveTraitFacing } from '../../lib/grants/trait-display'
import type { TraitFacingHost } from '../../lib/grants/trait-facing-host'
import type { ContentTrait } from '../../lib/grants/grants'
import {
  CREATURE_TRAIT_TEMPLATE_IDS,
  defaultCreatureTraitTemplateConfig,
  getCreatureTraitTemplate,
} from './templates'

const STAT_BLOCK_TEMPLATES = [
  'magic-resistance',
  'pack-tactics',
  'light-sensitivity',
  'legendary-resistance',
] as const

function rulesProseFromFacing(trait: ContentTrait, host: TraitFacingHost): string | undefined {
  const facing = resolveTraitFacing(trait, host)
  if (facing.status !== 'ready') return undefined
  for (const block of facing.document.blocks) {
    if (block.kind !== 'rules') continue
    return block.document
      .flatMap((paragraph) =>
        paragraph
          .filter((segment) => segment.kind === 'text')
          .map((segment) => (segment.kind === 'text' ? segment.value : '')),
      )
      .join('')
      .trim()
  }
  return undefined
}

describe('trait template facing separation', () => {
  it('exposes formatRules on every registry template and not formatDescription', () => {
    for (const templateId of CREATURE_TRAIT_TEMPLATE_IDS) {
      const template = getCreatureTraitTemplate(templateId)
      expect(template?.formatRules, templateId).toBeTypeOf('function')
      expect(template).not.toHaveProperty('formatDescription')
    }
  })

  for (const templateId of STAT_BLOCK_TEMPLATES) {
    it(`${templateId} differs between species and monster voice`, () => {
      const config = defaultCreatureTraitTemplateConfig(templateId) ?? {}
      const trait = contentTraitSchema.parse({
        kind: 'template',
        id: templateId,
        templateId,
        config,
      })
      const species = rulesProseFromFacing(trait, { host: 'species' })
      const monster = rulesProseFromFacing(trait, {
        host: 'monster',
        subject: 'the lich',
        lairEnabled: false,
      })
      expect(species).not.toBe(monster)
      expect(species).toMatch(/\byou\b/i)
      expect(monster).toMatch(/\bthe lich\b/i)
    })
  }
})
