import {
  formatCreatureRollAdjustmentSentence,
  formatCreatureSaveOutcomeOverrideNotation,
} from '../../../content/creature/traits/effects'
import { formatEquipmentGrantSentence } from '../../../content/lib/grants/equipment-grant'
import type {
  EquipmentCatalogContext,
  EquipmentCatalogScope,
  EquipmentReferenceUnresolvedReason,
} from '../../../content/equipment/equipment-catalog-context'
import {
  presentEquipmentReferenceDisplayName,
  resolveEquipmentSlugReference,
} from '../../../content/equipment/equipment-reference'
import {
  contentGrantSchema,
  formatDamageTypeGrantSentence,
  formatExclusiveGrantChoiceGrantSentence,
  formatFeatChoiceGrantSentence,
  formatLanguageChoiceGrantSentence,
  formatLanguageGrantSentence,
  formatResistanceGrantSentence,
  formatSenseGrantSentence,
  formatSpellsGrantSentenceFromResolutions,
  type ContentGrant,
  type GrantGroups,
} from '../../../content/lib/grants/grants'
import {
  formatArmorTrainingGrantSentence,
  formatSkillProficiencyGrantSentence,
  formatToolProficiencyGrantSentence,
  formatWeaponProficiencyGrantSentence,
} from '../../../content/lib/grants/proficiency-grant'
import type {
  SpellCatalogContext,
  SpellReferenceUnresolvedReason,
} from '../../../content/spell/spell-catalog-context'
import { resolveSpellReferenceOutcomes } from '../../../content/spell/spell-reference'
import { formatMovementGrantSentence } from '../../../vocab/movement-mode'
import type { FacingReason } from '../../facing/facing-reason'
import type { StatBlockProseDocument } from '../../prose/stat-block-prose'

type GrantProseVoice = 'character' | 'player'

export type GrantRulesProseContext = {
  spellCatalog?: SpellCatalogContext
  resolveSkillName?: (id: string) => string | undefined
  equipmentReferences?: { catalog: EquipmentCatalogContext; scope: EquipmentCatalogScope }
}

type GrantProseFormatters = {
  [Kind in Exclude<ContentGrant['kind'], 'spells'>]: (
    grant: Extract<ContentGrant, { kind: Kind }>,
    voice: GrantProseVoice,
    equipmentName: (slug: string) => string,
    skillName: (id: string) => string | undefined,
  ) => string
}

const GRANT_PROSE_FORMATTERS = {
  sense: (grant) => formatSenseGrantSentence(grant),
  resistances: (grant, voice) => formatResistanceGrantSentence(grant.damageTypes, undefined, voice),
  movement: formatMovementGrantSentence,
  languages: (grant, voice) => formatLanguageGrantSentence(grant.languageIds, undefined, voice),
  damageType: (grant) => formatDamageTypeGrantSentence(grant.damageTypes),
  weaponProficiency: ({ grant }, _voice, name) => formatWeaponProficiencyGrantSentence(grant, name),
  toolProficiency: ({ grant }, _voice, name) => formatToolProficiencyGrantSentence(grant, name),
  skillProficiency: ({ grant }, _voice, _equipmentName, skillName) =>
    formatSkillProficiencyGrantSentence(grant, skillName),
  armorTraining: ({ grant }, _voice, name) => formatArmorTrainingGrantSentence(grant, name),
  equipment: ({ grant }, _voice, name) => formatEquipmentGrantSentence(grant, name),
  languageChoice: formatLanguageChoiceGrantSentence,
  featChoice: formatFeatChoiceGrantSentence,
  exclusiveGrantChoice: formatExclusiveGrantChoiceGrantSentence,
  rollAdjustment: formatCreatureRollAdjustmentSentence,
  saveOutcomeOverride: ({ limitedUse }) =>
    `Character succeeds on a failed saving throw instead (${formatCreatureSaveOutcomeOverrideNotation(limitedUse)}).`,
} satisfies GrantProseFormatters

/** Projects authored group order and unlock levels without applying any grants. */
export function resolveGrantRulesProse(
  groups: GrantGroups,
  {
    spellCatalog,
    equipmentReferences,
    resolveSkillName = () => undefined,
  }: GrantRulesProseContext = {},
  voice: GrantProseVoice = 'character',
): { prose: StatBlockProseDocument; reason?: FacingReason } {
  let reason: FacingReason | undefined
  const prose = groups.flatMap((group) =>
    group.grants.flatMap((grant) => {
      const parsed = contentGrantSchema.safeParse(grant)
      if (!parsed.success) {
        reason ??= { code: 'unresolvable-record' }
        return []
      }
      const text = formatGrant(parsed.data).trim()
      if (!text) return []
      const prefix = group.unlock ? `Level ${group.unlock.level}: ` : ''
      return [[{ kind: 'text' as const, value: prefix + text }]]
    }),
  )

  return { prose, reason }

  function equipmentName(reference: string): string {
    const resolution = equipmentReferences
      ? resolveEquipmentSlugReference(
          reference,
          equipmentReferences.catalog,
          equipmentReferences.scope,
        )
      : { status: 'unresolved' as const, reason: 'catalog-unavailable' as const, reference }
    if (resolution.status === 'unresolved') {
      reason ??= referenceReason('equipment', resolution.reason)
    }
    return presentEquipmentReferenceDisplayName(resolution)
  }

  function formatGrant(grant: ContentGrant): string {
    if (grant.kind !== 'spells') {
      const format = GRANT_PROSE_FORMATTERS[grant.kind] as (
        value: typeof grant,
        voice: GrantProseVoice,
        equipmentName: (slug: string) => string,
        skillName: (id: string) => string | undefined,
      ) => string
      return format(grant, voice, equipmentName, resolveSkillName)
    }

    const resolutions = spellCatalog
      ? resolveSpellReferenceOutcomes(grant.spellIds, spellCatalog)
      : grant.spellIds.map((spellId) => ({
          status: 'unresolved' as const,
          spellId,
          reason: 'catalog-unavailable' as const,
        }))
    for (const resolution of resolutions) {
      if (resolution.status === 'resolved') continue
      reason ??= referenceReason('spells', resolution.reason)
    }
    return formatSpellsGrantSentenceFromResolutions(grant, resolutions)
  }
}

function referenceReason(
  catalog: 'equipment' | 'spells',
  reason: EquipmentReferenceUnresolvedReason | SpellReferenceUnresolvedReason,
): FacingReason {
  if (reason === 'catalog-loading') return { code: 'catalog-pending', catalog }
  if (
    reason === 'catalog-error' ||
    reason === 'catalog-unavailable' ||
    reason === 'catalog-scope-mismatch'
  ) {
    return { code: 'catalog-error', catalog }
  }
  return {
    code: catalog === 'equipment' ? 'missing-equipment-reference' : 'missing-spell-reference',
  }
}
