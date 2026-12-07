import { createElement } from 'react'
import { type DisplayConfig, type FormItem } from '@rpg/ui/form'

import { buildActiveLanguageFieldOptions } from '@/features/vocabulary'
import { languageMultiComboboxField } from '@/lib/forms/language-combobox-form-fields.lib'
import { getContentTypeMidSentenceLabel } from '@/features/content/lib/content-type-labels'

import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { SpeciesPersonalNameComponentsField } from '../components/species-personal-name-components-field'
import {
  CULTURE_ID_FIELD,
  CULTURE_NAME_FIELD,
  CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD,
  CULTURE_NAMING_SUPPORTED_FIELD,
  CULTURE_USE_OVERRIDE_FIELD,
} from './species-culture-form-schema'

export {
  CULTURE_FIELD_PREFIX,
  CULTURE_ID_FIELD,
  CULTURE_NAME_FIELD,
  CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD,
  CULTURE_NAMING_SUPPORTED_FIELD,
  CULTURE_USE_OVERRIDE_FIELD,
  cultureFormSchemaRefinement,
  cultureToFormValues,
  speciesCultureFormSchema,
  type SpeciesCultureFormValues,
} from './species-culture-form-schema'

const CULTURE_NAMING_ALERT_DISPLAY: DisplayConfig = {
  kind: 'display',
  id: 'culture-naming-alert',
  content: {
    variant: 'notice',
    notice: {
      tone: 'warning',
      title: 'Name generation unavailable',
      message:
        'Name generation and personal name components are not yet supported for homebrew species.',
    },
  },
}

function isSystemSpecies(ctx: ContentFormCtx): boolean {
  return ctx.entityCatalogLayer === 'system'
}

function isHomebrewSpecies(ctx: ContentFormCtx): boolean {
  return ctx.entityCatalogLayer === 'homebrew'
}

function visibleWhenCultureOverrideActive() {
  return {
    dependsOn: [CULTURE_USE_OVERRIDE_FIELD],
    visibleWhen: (watched: Record<string, unknown>) => watched[CULTURE_USE_OVERRIDE_FIELD] === true,
  }
}

function visibleWhenNamingSupportedAndNotHomebrew(ctx: ContentFormCtx) {
  return {
    dependsOn: [CULTURE_NAMING_SUPPORTED_FIELD],
    visibleWhen: (watched: Record<string, unknown>) =>
      watched[CULTURE_NAMING_SUPPORTED_FIELD] === true && !isHomebrewSpecies(ctx),
  }
}

export function cultureFields(ctx: ContentFormCtx): FormItem {
  const systemSpecies = isSystemSpecies(ctx)
  const homebrewSpecies = isHomebrewSpecies(ctx)

  return {
    kind: 'group',
    heading: { label: 'Culture' },
    fields: [
      {
        type: 'switch',
        name: CULTURE_USE_OVERRIDE_FIELD,
        label: 'Use a different culture tradition',
        hint: `Override the default culture id derived from this ${getContentTypeMidSentenceLabel('species')} slug.`,
        visibility: {
          dependsOn: [],
          visibleWhen: () => !systemSpecies,
        },
      },
      {
        type: 'text',
        name: CULTURE_ID_FIELD,
        label: 'Culture id',
        visibility: {
          dependsOn: [],
          visibleWhen: () => false,
        },
      },
      {
        type: 'text',
        name: CULTURE_NAME_FIELD,
        label: 'Culture name',
        hint: 'Display name for this species’ cultural tradition, used by culture-aware features such as the name generator.',
        required: true,
        disabled: systemSpecies,
        visibility: visibleWhenCultureOverrideActive(),
      },
      languageMultiComboboxField({
        name: 'languageAffinities',
        label: 'Language affinities',
        hint: 'Recommended languages for origin picks. Does not grant languages or expand selectable pools.',
        options: buildActiveLanguageFieldOptions(ctx.languageVocabulary),
      }),
      {
        type: 'switch',
        name: CULTURE_NAMING_SUPPORTED_FIELD,
        label: 'Name generation supported',
        visibility: {
          dependsOn: [],
          visibleWhen: () => false,
        },
      },
      ...(homebrewSpecies ? [CULTURE_NAMING_ALERT_DISPLAY] : []),
      {
        kind: 'slot',
        name: CULTURE_NAMING_PERSONAL_NAME_COMPONENTS_FIELD,
        visibility: visibleWhenNamingSupportedAndNotHomebrew(ctx),
        render: () =>
          createElement(SpeciesPersonalNameComponentsField, {
            disabled: systemSpecies,
          }),
      },
    ],
  }
}
