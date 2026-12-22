import { parseSelectNumberInput } from '@rpg/contracts'
import {
  formatClassSpellcastingFeatureRules,
  spellcastingGrantingFeatureDisplayName,
  type CharacterClass,
  type ClassBodyFeature,
  type FacingBlock,
  FacingDocument,
  resolveAuthoredName,
  type FacingResolution,
} from '@rpg/contracts'

import {
  featureFromFormRow,
  type FeatureRowForm,
} from '../../../../classes/lib/class-feature-form-fields'
import type { ClassFacingHostContext } from '../class-facing-host'

function normalizeIntroHtml(intro: string | undefined): string | undefined {
  const trimmed = intro?.trim()
  return trimmed ? intro : undefined
}

function previewCharacterClass(
  host: ClassFacingHostContext,
  feature: ClassBodyFeature,
): CharacterClass {
  return {
    id: `${host.rulesetId}:preview`,
    rulesetId: host.rulesetId,
    name: host.className.trim() || 'Class',
    primaryAbilities: ['int'],
    hitDie: 6,
    proficiencies: {
      savingThrows: ['int', 'wis'],
      armor: { categories: [], items: [] },
      weapons: { categories: [], items: [] },
    },
    features: [feature],
    spellcasting: host.spellcasting,
  } as unknown as CharacterClass
}

function spellcastingRulesDocument(
  host: ClassFacingHostContext,
  row: FeatureRowForm & { kind: 'spellcasting' },
) {
  if (!host.spellcasting || !host.spellcastingProgression) return null

  const level = parseSelectNumberInput(row.level)
  if (level === undefined) return null

  const feature = featureFromFormRow({
    ...row,
    level: String(level),
    id: row.id ?? 'spellcasting-rules-preview',
  })

  return formatClassSpellcastingFeatureRules({
    characterClass: previewCharacterClass(host, feature),
    config: host.spellcastingProgression,
    focusKinds: host.spellcasting.focusKinds,
    spellsById: host.spellsById,
  })
}

function introPartialDocument(
  title: string,
  introHtml: string | undefined,
  rulesDocument?: NonNullable<ReturnType<typeof spellcastingRulesDocument>>,
): FacingDocument {
  const blocks: FacingBlock[] = []
  if (introHtml) blocks.push({ kind: 'richText', html: introHtml })
  if (rulesDocument?.length) blocks.push({ kind: 'rules', document: rulesDocument })
  return FacingDocument.create(resolveAuthoredName(title), [], blocks)
}

export function resolveSpellcastingClassFeatureFacing(
  row: FeatureRowForm & { kind: 'spellcasting' },
  host: ClassFacingHostContext,
): FacingResolution {
  const title = spellcastingGrantingFeatureDisplayName({
    name: row.name,
    featureId: row.id,
  })
  const introHtml = normalizeIntroHtml(row.intro)

  if (!host.spellcastingProgression) {
    return introHtml
      ? {
          status: 'incomplete',
          reason: { code: 'spellcasting-progression-unavailable' },
          document: introPartialDocument(title, introHtml),
        }
      : { status: 'unavailable', reason: { code: 'spellcasting-progression-unavailable' } }
  }

  if (!host.spellcasting) {
    return introHtml
      ? {
          status: 'incomplete',
          reason: { code: 'incomplete-spellcasting' },
          document: introPartialDocument(title, introHtml),
        }
      : { status: 'incomplete', reason: { code: 'incomplete-spellcasting' } }
  }

  const rulesDocument = spellcastingRulesDocument(host, row)
  if (!rulesDocument?.length) {
    return introHtml
      ? {
          status: 'incomplete',
          reason: { code: 'incomplete-spellcasting' },
          document: introPartialDocument(title, introHtml),
        }
      : { status: 'incomplete', reason: { code: 'incomplete-spellcasting' } }
  }

  return {
    status: 'ready',
    document: introPartialDocument(title, introHtml, rulesDocument),
  }
}

export function resolvePersistedSpellcastingClassFeatureFacing(
  feature: Extract<ClassBodyFeature, { kind: 'spellcasting' }>,
  host: ClassFacingHostContext,
): FacingResolution {
  return resolveSpellcastingClassFeatureFacing(
    {
      id: feature.id,
      kind: 'spellcasting',
      name: feature.name,
      intro: feature.intro,
      level: String(feature.level),
      grantGroups: [],
      tables: [],
      available: 'available' in feature && feature.available === false ? false : true,
    },
    host,
  )
}
