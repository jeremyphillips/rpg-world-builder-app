import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  CONTENT_TYPE_KEYS,
  CONTENT_TYPE_TERMS,
  getActionEconomySectionLabel,
  getMonsterActionKindLabel,
  getTermCollectionLabel,
  getTermSentenceForm,
  MONSTER_ACTION_KIND_ENTRIES,
} from '@rpg/contracts'
import { MONSTER_ACTION_SECTIONS } from '@rpg/contracts/content'
import { describe, expect, it } from 'vitest'

import { masterDetailEmptySectionLabel } from '../../../lib/master-detail/master-detail-constants'
import { LEGENDARY_ACTION_CATEGORY_LABELS } from '../actions/acquisition/monster-action-acquisition-labels'
import {
  MONSTER_ACTIONS_HEADING,
  MONSTER_BONUS_ACTIONS_HEADING,
  MONSTER_LEGENDARY_ACTIONS_HEADING,
  MONSTER_REACTIONS_HEADING,
  monsterActionSectionEmptyLabel,
  monsterActionSectionHeading,
} from '../actions/list/monster-action-list-labels'
import { formatMonsterActionMultiattackPreviewConfigureHint } from '../actions/previews/monster-action-preview-labels'

const libRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

function collectLabelSources(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue
      files.push(...collectLabelSources(path))
      continue
    }
    if (
      entry.name.endsWith('-labels.ts') ||
      entry.name.endsWith('-copy.ts') ||
      entry.name.endsWith('-notices.ts')
    ) {
      files.push(path)
    }
  }
  return files
}

const labelSources = collectLabelSources(libRoot)
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n')

describe('monster form label modules', () => {
  it('uses contract action-economy section headings', () => {
    expect(MONSTER_ACTIONS_HEADING).toBe(getActionEconomySectionLabel('action'))
    expect(MONSTER_BONUS_ACTIONS_HEADING).toBe(getActionEconomySectionLabel('bonus-action'))
    expect(MONSTER_REACTIONS_HEADING).toBe(getActionEconomySectionLabel('reaction'))
  })

  it('formats section empty copy from section headings via the master-detail template', () => {
    for (const section of MONSTER_ACTION_SECTIONS) {
      expect(monsterActionSectionEmptyLabel(section)).toBe(
        masterDetailEmptySectionLabel(monsterActionSectionHeading(section).toLowerCase()),
      )
    }
    expect(monsterActionSectionEmptyLabel('bonusActions')).toBe(
      masterDetailEmptySectionLabel('bonus actions'),
    )
    expect(monsterActionSectionEmptyLabel('legendaryActions')).toBe(
      masterDetailEmptySectionLabel(MONSTER_LEGENDARY_ACTIONS_HEADING.toLowerCase()),
    )
  })

  it('derives multiattack preview configure hint noun from action kind vocab', () => {
    const noun = getTermSentenceForm(MONSTER_ACTION_KIND_ENTRIES.multiattack, 1)
    expect(formatMonsterActionMultiattackPreviewConfigureHint('steps')).toBe(
      `Configure steps to preview this ${noun}.`,
    )
  })

  it('wires legendary reference category label from action kind vocabulary', () => {
    expect(LEGENDARY_ACTION_CATEGORY_LABELS.reference).toBe(
      getMonsterActionKindLabel('action-reference'),
    )
  })

  it('does not duplicate the primary spellcasting validation message', () => {
    expect(labelSources).not.toContain('Only one Spellcasting profile is allowed.')
  })

  it('does not embed catalog nouns as string literals', () => {
    const owned = CONTENT_TYPE_KEYS.flatMap((key) => {
      const term = CONTENT_TYPE_TERMS[key]
      return [term.label, getTermCollectionLabel(term)]
    })
    const literals = [...labelSources.matchAll(/'([^'\\]+)'|"([^"\\]+)"/g)].map(
      (match) => match[1] ?? match[2] ?? '',
    )
    for (const noun of owned) {
      expect(literals, noun).not.toContain(noun)
    }
  })
})
