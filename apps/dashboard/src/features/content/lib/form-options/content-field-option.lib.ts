import {
  classHasSpellcasting,
  isArmorEquipment,
  isWeaponEquipment,
  TOOL_CATEGORY_ENTRIES,
  type CharacterClass,
  type CatalogLayer,
  type ContentTypeKey,
  type ContentPurposeSelectors,
  type Equipment,
  type Feat,
  type SkillProficiency,
  type Spell,
  type ToolEquipment,
} from '@rpg/contracts'
import type { ComboboxFieldConfig, FieldOption } from '@rpg/ui/form'

import { resolveEquipmentComboboxFilterValues } from '@/lib/equipment/resolve-equipment-grant-filter-dimensions.lib'

import { nounFromContentType } from '../content-type-labels'
import { shouldPresentCatalogLayer } from '../content-type-presentation'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import {
  buildGrantSpellReferencePresentationFromAuthoring,
  type GrantSpellReferencePresentation,
} from '../forms/grants/grant-spell-reference-presentation.lib'

const HOMEBREW_OPTION_DESCRIPTION = 'Homebrew'

interface ContentOptionEntity {
  slug: string
  name: string
  catalogLayer: CatalogLayer
}

/** Maps a catalog entity to a combobox option (slug value, name label). */
export function toContentFieldOption(
  entity: ContentOptionEntity,
  contentType: ContentTypeKey,
): FieldOption {
  return {
    value: entity.slug,
    label: entity.name,
    ...(shouldPresentCatalogLayer(contentType) && entity.catalogLayer === 'homebrew'
      ? { description: HOMEBREW_OPTION_DESCRIPTION }
      : {}),
  }
}

function sortFieldOptions(options: FieldOption[]): FieldOption[] {
  return [...options].sort((a, b) => a.label.localeCompare(b.label))
}

export function toSortedContentFieldOptions<T extends ContentOptionEntity>(
  entities: readonly T[] | undefined,
  contentType: ContentTypeKey,
): FieldOption[] {
  return sortFieldOptions(
    entities?.map((entity) => toContentFieldOption(entity, contentType)) ?? [],
  )
}

export function referenceClassFieldOptions(
  selectors: ContentPurposeSelectors<CharacterClass> | undefined,
): FieldOption[] {
  return toSortedContentFieldOptions(selectors?.forReference(), 'classes')
}

export function referenceSpellcastingClassFieldOptions(
  selectors: ContentPurposeSelectors<CharacterClass> | undefined,
): FieldOption[] {
  return toSortedContentFieldOptions(
    selectors?.forReference().filter(classHasSpellcasting),
    'classes',
  )
}

export function referenceEquipmentFieldOptions(
  selectors: ContentPurposeSelectors<Equipment> | undefined,
): FieldOption[] {
  return toSortedContentFieldOptions(selectors?.forReference(), 'equipment')
}

export function referenceWeaponComboboxFieldOptions(
  selectors: ContentPurposeSelectors<Equipment> | undefined,
): FieldOption[] {
  return sortFieldOptions(
    selectors
      ?.forReference()
      .filter(isWeaponEquipment)
      .map((item) => ({
        ...toContentFieldOption(item, 'equipment'),
        filterValues: resolveEquipmentComboboxFilterValues(item),
      })) ?? [],
  )
}

export function referenceArmorComboboxFieldOptions(
  selectors: ContentPurposeSelectors<Equipment> | undefined,
): FieldOption[] {
  return sortFieldOptions(
    selectors
      ?.forReference()
      .filter(isArmorEquipment)
      .map((item) => ({
        ...toContentFieldOption(item, 'equipment'),
        filterValues: resolveEquipmentComboboxFilterValues(item),
      })) ?? [],
  )
}

export function referenceToolComboboxFieldOptions(
  selectors: ContentPurposeSelectors<Equipment> | undefined,
): FieldOption[] {
  return sortFieldOptions(
    selectors
      ?.forReference()
      .filter((item): item is ToolEquipment => item.kind === 'tool')
      .map((item) => ({
        ...toContentFieldOption(item, 'equipment'),
        filterValues: resolveEquipmentComboboxFilterValues(item),
        classification: TOOL_CATEGORY_ENTRIES[item.toolCategory].label,
      })) ?? [],
  )
}

export function referenceSkillFieldOptions(
  selectors: ContentPurposeSelectors<SkillProficiency> | undefined,
): FieldOption[] {
  return toSortedContentFieldOptions(selectors?.forReference(), 'skill-proficiencies')
}

function toSpellReferenceFieldOption(spell: Spell): FieldOption {
  return {
    value: spell.id,
    label: spell.name,
    ...(shouldPresentCatalogLayer('spells') && spell.catalogLayer === 'homebrew'
      ? { description: HOMEBREW_OPTION_DESCRIPTION }
      : {}),
  }
}

/**
 * Combobox options for new spell selection (`forReference()` — excludes draft).
 * Persisted grant ids resolve via `ContentFormCtx.spellCatalogById`, not these labels.
 */
export function referenceSpellFieldOptions(
  selectors: ContentPurposeSelectors<Spell> | undefined,
): FieldOption[] {
  return sortFieldOptions(selectors?.forReference().map(toSpellReferenceFieldOption) ?? [])
}

export function toSpellReferenceFieldOptions(spells: readonly Spell[]): FieldOption[] {
  return sortFieldOptions(spells.map(toSpellReferenceFieldOption))
}

export function referenceFeatFieldOptions(
  selectors: ContentPurposeSelectors<Feat> | undefined,
): FieldOption[] {
  return toSortedContentFieldOptions(selectors?.forReference(), 'feats')
}

/** Spell reference presentation for grant row headers and combobox label resolution. */
export function spellReferencePresentationFromCtx(
  ctx: ContentFormCtx,
): GrantSpellReferencePresentation {
  return buildGrantSpellReferencePresentationFromAuthoring({
    status: ctx.spellCatalogStatus,
    spellsById: ctx.spellCatalogById,
  })
}

export type AuthoredSpellReferenceComboboxFieldConfig = Omit<
  ComboboxFieldConfig,
  'options' | 'resolveOptionLabel' | 'noun' | 'type' | 'recommendation'
> &
  Pick<ComboboxFieldConfig, 'name' | 'label'>

/** Combobox field for persisted spell ids — picker options vs authoritative catalog. */
export function authoredSpellReferenceComboboxField(
  ctx: ContentFormCtx,
  config: AuthoredSpellReferenceComboboxFieldConfig,
): ComboboxFieldConfig {
  const spellReferences = spellReferencePresentationFromCtx(ctx)

  return {
    type: 'combobox',
    ...config,
    options: referenceSpellFieldOptions(ctx.options?.spells),
    resolveOptionLabel: (spellId) => spellReferences.displayName(spellId),
    noun: nounFromContentType('spells'),
  } as ComboboxFieldConfig
}
