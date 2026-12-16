import type { FieldVisibility, FormItem } from '@rpg/ui/form'

import { persistedGrantGroupField } from '../../../lib/forms/grants/persisted-grant-fields'
import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import { monsterFormAdvisoryDisplay } from '../advisories/monster-form-advisory-presentation'
import { defineMasterDetailItemNoun } from '../../../lib/master-detail/master-detail-item-noun'
import { insertMonsterFormAvailabilityField } from '../creature-forms/monster-form-availability-fields'
import { OutsideWaterBreathSlot } from '../../components/form/slots/traits/outside-water-breath.slot'
import { OUTSIDE_WATER_BREATH_TOGGLE_LABEL } from '@/features/content/lib/creature-traits/outside-water-breath-toggle'
import type { MonsterFormAdvisory } from '../advisories/monster-form-advisories'
import {
  MONSTER_CUSTOM_DESCRIPTION_LABEL,
  MONSTER_CUSTOM_DESCRIPTION_HINT,
  MONSTER_RULES_TEXT_LABEL,
} from '../form/monster-identity-form-labels'
import {
  outsideWaterBreathDurationEnabled,
  type OutsideWaterBreathDurationFields,
} from '@/features/content/lib/creature-traits/outside-water-breath.lib'

import { assembleCreatureTraitTemplateFields } from '@/features/content/lib/creature-traits/creature-trait-template-field-assembler'
import { traitSaveAuthoringFields } from '@/features/content/lib/creature-traits/trait-save-authoring-fields'

import { monsterTraitPresetFields } from './monster-trait-preset-fields'

function visibleForTraitKind(kind: 'custom' | 'save'): FieldVisibility {
  return {
    dependsOn: ['kind'],
    visibleWhen: (watched) => watched['kind'] === kind,
  }
}

export const MONSTER_TRAIT_ITEM_NOUN = defineMasterDetailItemNoun({
  label: 'Trait',
  singular: 'trait',
  plural: 'traits',
})

export function monsterTraitItemFields(): FormItem[] {
  return [
    {
      type: 'richtext',
      name: 'description',
      label: MONSTER_RULES_TEXT_LABEL,
      visibility: visibleForTraitKind('custom'),
    },
  ]
}

/** Config fields for a monster `kind: 'template'` row. */
export function monsterTraitTemplateFields(templateId?: string): FormItem[] {
  if (!templateId) {
    return [
      {
        type: 'richtext',
        name: 'details',
        label: MONSTER_CUSTOM_DESCRIPTION_LABEL,
        hint: MONSTER_CUSTOM_DESCRIPTION_HINT,
        optionalDisclosure: { intent: 'add', actionSubject: 'details' },
      },
    ]
  }
  return assembleCreatureTraitTemplateFields({
    templateId,
    host: 'monster',
  }).map((field) => {
    if ('name' in field && field.name === 'details') {
      return {
        ...field,
        label: MONSTER_CUSTOM_DESCRIPTION_LABEL,
        hint: MONSTER_CUSTOM_DESCRIPTION_HINT,
      }
    }
    return field
  })
}

function isPresetRow(row: unknown): row is { definitionId: string } & Record<string, unknown> {
  return (
    typeof row === 'object' &&
    row !== null &&
    'definitionId' in row &&
    typeof row.definitionId === 'string' &&
    !('templateId' in row)
  )
}

function isTemplateRow(row: unknown): row is { templateId: string; config?: unknown } {
  return (
    typeof row === 'object' &&
    row !== null &&
    'templateId' in row &&
    typeof row.templateId === 'string'
  )
}

function isSaveAuthoredRow(row: unknown): row is { kind: 'save' } & Record<string, unknown> {
  return typeof row === 'object' && row !== null && 'kind' in row && row.kind === 'save'
}

function presetParameterFields(
  row: { definitionId: string } & Record<string, unknown>,
  ctx: Pick<ContentFormCtx, 'damageTypeVocabulary'>,
): FormItem[] {
  if (row.definitionId !== 'water-breathing') {
    return monsterTraitPresetFields(row.definitionId, ctx)
  }
  return [
    {
      kind: 'slot',
      composition: 'control',
      name: 'outsideWaterBreathToggle',
      sharedBindingNames: ['outsideWaterBreathAmount', 'outsideWaterBreathUnit'],
      heading: { label: OUTSIDE_WATER_BREATH_TOGGLE_LABEL },
      render: () => <OutsideWaterBreathSlot />,
    },
    ...(outsideWaterBreathDurationEnabled(row as OutsideWaterBreathDurationFields)
      ? monsterTraitPresetFields(row.definitionId, ctx)
      : []),
  ]
}

/**
 * Trait detail order: advisory, mechanics, then supplemental prose.
 * Custom description is primary content and stays immediately after the advisory.
 */
export function monsterTraitDetailFields(input: {
  row: unknown
  advisories: readonly MonsterFormAdvisory[]
  rowPath: string
  monsterName: string
  ctx: ContentFormCtx
}): FormItem[] {
  const advisoryItem = monsterFormAdvisoryDisplay(input.advisories, input.rowPath)
  if (isTemplateRow(input.row)) {
    return insertMonsterFormAvailabilityField([
      advisoryItem,
      ...monsterTraitTemplateFields(input.row.templateId),
    ])
  }
  if (isSaveAuthoredRow(input.row)) {
    return insertMonsterFormAvailabilityField([
      advisoryItem,
      ...traitSaveAuthoringFields(input.ctx as ContentFormCtx, {
        previewContext: { kind: 'challenge-rating' },
        includeInlineTitleName: false,
      }),
    ])
  }
  if (!isPresetRow(input.row)) {
    return insertMonsterFormAvailabilityField([
      advisoryItem,
      ...monsterTraitItemFields(),
      { ...persistedGrantGroupField(input.ctx), visibility: visibleForTraitKind('custom') },
    ])
  }
  return insertMonsterFormAvailabilityField([
    advisoryItem,
    ...presetParameterFields(input.row, input.ctx),
  ])
}
