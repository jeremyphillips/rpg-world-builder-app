/**
 * Phase 4 validation sweep for dashboard forms outside the content catalog registry.
 */
import { describe, it } from 'vitest'
import {
  assertFieldPathsRegistered,
  assertInvalidSubmitUsesRefinedMessages,
  assertRegistryCoverage,
} from '@rpg/ui/form/test-utils'

import {
  buildRulesConfigFields,
  buildCreateRulesFields,
  createRulesSchema,
  resolveRulesSchema,
} from '@/features/campaign/lib/rules/character-configuration/character-configuration-form'
import {
  buildActiveCreatureTypeFieldOptions,
  buildAttackResolutionModeFieldOptions,
  buildEditionPresetFieldOptions,
  buildSeedAttackResolutionModeVocabulary,
  buildSeedCreatureTypeVocabulary,
  buildSeedEditionPresetVocabulary,
} from '@/features/vocabulary'
import {
  buildMechanicsConfigFields,
  mechanicsValuesSchema,
} from '@/features/campaign/lib/rules/mechanics/mechanics-form-fields'
import {
  createIdentityFields,
  createIdentitySchema,
  flavorFields,
  flavorSchema,
  settingsIdentityFields,
} from '@/features/campaign/lib/settings/campaign-profile-form-fields'
import { campaignSettingsSchema } from '@/features/campaign/lib/settings/campaign-settings-form-values'
import { buildWorldSettingsFields } from '@/features/campaign/lib/settings/world-settings-form-fields'
import { accountFields, accountFormSchema } from '@/features/user/lib/account-fields'
import {
  changePasswordFields,
  changePasswordFormSchema,
} from '@/features/user/lib/change-password-fields'
import {
  buildVocabularyEntrySheetFields,
  vocabularyEntrySheetFormSchema,
} from '@/features/vocabulary/lib/vocabulary-entry-form-fields'

const vocabularyEntryCreateFields = buildVocabularyEntrySheetFields({
  groupId: 'vocabulary-entry-create-registry',
  pending: false,
  available: true,
})

const vocabularyEntryEditFields = buildVocabularyEntrySheetFields({
  groupId: 'vocabulary-entry-edit-registry',
  pending: false,
  available: true,
})

const creatureTypeOptions = buildActiveCreatureTypeFieldOptions(buildSeedCreatureTypeVocabulary())
const editionPresetOptions = buildEditionPresetFieldOptions(buildSeedEditionPresetVocabulary())
const attackResolutionOptions = buildAttackResolutionModeFieldOptions(
  buildSeedAttackResolutionModeVocabulary(),
)

const SLOT_IGNORE = [/^_/] as const
const RULES_CONFIG_IGNORE = [
  ...SLOT_IGNORE,
  /^standardArray(\.|$)/,
  /^levelZeroStandardArray(\.|$)/,
  /^xpThresholdOverrides(\.|$)/,
  /^slotProgressions(\.|$)/,
] as const

describe('dashboard form validation', () => {
  it('account profile', () => {
    assertFieldPathsRegistered(accountFields)
    assertRegistryCoverage(accountFormSchema, accountFields)
    assertInvalidSubmitUsesRefinedMessages(accountFormSchema, accountFields)
  })

  it('change password', () => {
    assertFieldPathsRegistered(changePasswordFields)
    assertRegistryCoverage(changePasswordFormSchema, changePasswordFields)
    assertInvalidSubmitUsesRefinedMessages(changePasswordFormSchema, changePasswordFields, {
      invalidValue: {
        currentPassword: '',
        newPassword: 'short',
        confirmNewPassword: 'different',
      },
    })
  })

  it('campaign create identity step', () => {
    assertFieldPathsRegistered(createIdentityFields)
    assertRegistryCoverage(createIdentitySchema, createIdentityFields)
    assertInvalidSubmitUsesRefinedMessages(createIdentitySchema, createIdentityFields)
  })

  it('campaign create rules step', () => {
    const createRulesFields = buildCreateRulesFields()
    assertFieldPathsRegistered(createRulesFields)
    assertRegistryCoverage(createRulesSchema, createRulesFields)
    assertInvalidSubmitUsesRefinedMessages(createRulesSchema, createRulesFields, {
      invalidValue: { startingLevel: 0, importedCharactersPolicy: 'disabled' },
    })
  })

  it('campaign create flavor step', () => {
    assertFieldPathsRegistered(flavorFields)
    assertRegistryCoverage(flavorSchema, flavorFields)
    assertInvalidSubmitUsesRefinedMessages(flavorSchema, flavorFields, {
      invalidValue: { playStyle: ['not-a-style'] },
    })
  })

  it('campaign settings (identity + flavor + world)', () => {
    const fields = [...settingsIdentityFields, ...flavorFields, ...buildWorldSettingsFields([])]
    assertFieldPathsRegistered(fields)
    assertRegistryCoverage(campaignSettingsSchema, fields, { ignorePaths: [/^media(\.|$)/] })
    assertInvalidSubmitUsesRefinedMessages(campaignSettingsSchema, fields, {
      invalidValue: { name: '' },
    })
  })

  it('character configuration (rules config)', () => {
    const fields = buildRulesConfigFields(creatureTypeOptions)
    const schema = resolveRulesSchema()

    assertFieldPathsRegistered(fields)
    assertRegistryCoverage(schema, fields, { ignorePaths: RULES_CONFIG_IGNORE })
    assertInvalidSubmitUsesRefinedMessages(schema, fields, {
      invalidValue: { startingLevel: 0 },
    })
  })

  it('mechanics configuration', () => {
    const fields = buildMechanicsConfigFields({
      editionPresetOptions,
      attackResolutionModeOptions: attackResolutionOptions,
    })

    assertFieldPathsRegistered(fields)
    assertRegistryCoverage(mechanicsValuesSchema, fields, { ignorePaths: SLOT_IGNORE })
    assertInvalidSubmitUsesRefinedMessages(mechanicsValuesSchema, fields)
  })

  const VOCABULARY_ENTRY_DYNAMIC_FIELD_IGNORE = [
    'languageAffinities',
    'languageAffinities.*',
  ] as const

  it('vocabulary entry create sheet', () => {
    assertFieldPathsRegistered(vocabularyEntryCreateFields)
    assertRegistryCoverage(vocabularyEntrySheetFormSchema, vocabularyEntryCreateFields, {
      ignorePaths: VOCABULARY_ENTRY_DYNAMIC_FIELD_IGNORE,
    })
    assertInvalidSubmitUsesRefinedMessages(
      vocabularyEntrySheetFormSchema,
      vocabularyEntryCreateFields,
    )
  })

  it('vocabulary entry edit sheet', () => {
    assertFieldPathsRegistered(vocabularyEntryEditFields)
    assertRegistryCoverage(vocabularyEntrySheetFormSchema, vocabularyEntryEditFields, {
      ignorePaths: VOCABULARY_ENTRY_DYNAMIC_FIELD_IGNORE,
    })
    assertInvalidSubmitUsesRefinedMessages(
      vocabularyEntrySheetFormSchema,
      vocabularyEntryEditFields,
      {
        invalidValue: { id: 'fey', label: '', description: '', status: 'active' },
      },
    )
  })
})
