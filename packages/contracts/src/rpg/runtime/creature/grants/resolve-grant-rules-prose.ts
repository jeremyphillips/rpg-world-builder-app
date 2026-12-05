import {
  formatCreatureRollAdjustmentSentence,
  formatCreatureSaveOutcomeOverrideNotation,
} from '../../../content/creature/traits/effects'
import { formatEquipmentGrantSentence } from '../../../content/lib/grants/equipment-grant'
import {
  contentGrantSchema,
  formatDamageTypeGrantSentence,
  formatFeatChoiceGrantSentence,
  formatLanguageChoiceGrantSentence,
  formatLanguageGrantSentence,
  formatResistanceGrantSentence,
  formatSenseGrantSentence,
  formatSpellsGrantSentence,
  type ContentGrant,
  type GrantGroups,
} from '../../../content/lib/grants/grants'
import {
  formatArmorTrainingGrantSentence,
  formatSkillProficiencyGrantSentence,
  formatToolProficiencyGrantSentence,
  formatWeaponProficiencyGrantSentence,
} from '../../../content/lib/grants/proficiency-grant'
import { formatMovementGrantSentence } from '../../../vocab/movement-mode'
import type { StatBlockProseDocument } from '../../prose/stat-block-prose'

type GrantProseFormatters = {
  [Kind in ContentGrant['kind']]: (grant: Extract<ContentGrant, { kind: Kind }>) => string
}

const GRANT_PROSE_FORMATTERS = {
  sense: (grant) => formatSenseGrantSentence(grant),
  resistances: (grant) => formatResistanceGrantSentence(grant.damageTypes),
  movement: formatMovementGrantSentence,
  languages: (grant) => formatLanguageGrantSentence(grant.languageIds),
  damageType: (grant) => formatDamageTypeGrantSentence(grant.damageTypes),
  weaponProficiency: ({ grant }) => formatWeaponProficiencyGrantSentence(grant),
  toolProficiency: ({ grant }) => formatToolProficiencyGrantSentence(grant),
  skillProficiency: ({ grant }) => formatSkillProficiencyGrantSentence(grant),
  armorTraining: ({ grant }) => formatArmorTrainingGrantSentence(grant),
  languageChoice: formatLanguageChoiceGrantSentence,
  featChoice: formatFeatChoiceGrantSentence,
  equipment: ({ grant }) => formatEquipmentGrantSentence(grant),
  spells: (grant) => formatSpellsGrantSentence(grant),
  rollAdjustment: formatCreatureRollAdjustmentSentence,
  saveOutcomeOverride: ({ limitedUse }) =>
    `Character succeeds on a failed saving throw instead (${formatCreatureSaveOutcomeOverrideNotation(limitedUse)}).`,
} satisfies GrantProseFormatters

/** Projects authored group order and unlock levels without applying any grants. */
export function resolveGrantRulesProse(groups: GrantGroups): StatBlockProseDocument {
  return groups.flatMap((group) =>
    group.grants.flatMap((grant) => {
      const parsed = contentGrantSchema.safeParse(grant)
      if (!parsed.success) return []
      const format = GRANT_PROSE_FORMATTERS[parsed.data.kind] as (value: ContentGrant) => string
      const text = format(parsed.data).trim()
      if (!text) return []
      const prefix = group.unlock ? `Level ${group.unlock.level}: ` : ''
      return [[{ kind: 'text' as const, value: prefix + text }]]
    }),
  )
}
