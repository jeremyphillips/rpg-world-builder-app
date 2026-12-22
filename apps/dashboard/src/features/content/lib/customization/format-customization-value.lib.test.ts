import { buildContentPurposeSelectors } from '@rpg/contracts'
import type { ComboboxFieldConfig, FieldConfig } from '@rpg/ui/form'
import { describe, expect, it } from 'vitest'

import {
  AVAILABILITY_STATUS_AVAILABLE,
  AVAILABILITY_STATUS_UNAVAILABLE,
} from '@/lib/campaign-availability/availability-status-summary.lib'

import { formatContentReferenceUnavailable } from '../content-type-labels'
import { spellReferencePresentationFromCtx } from '../form-options/content-field-option.lib'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import {
  formatCustomizationReferenceUnavailable,
  formatCustomizationValue,
} from './format-customization-value.lib'

function buildSpellCtx(spellCatalogStatus: ContentFormCtx['spellCatalogStatus']): ContentFormCtx {
  return {
    spellCatalogStatus,
    spellCatalogById: new Map(),
    options: { spells: buildContentPurposeSelectors([]) },
  } as unknown as ContentFormCtx
}

const missingClassSlug = 'srd-cc-5.2.1:missing-class'

describe('formatCustomizationValue body-row availability', () => {
  it('formats effective defaults as Available / Unavailable instead of Yes / No', () => {
    expect(
      formatCustomizationValue({
        path: 'available',
        value: undefined,
        field: undefined,
        ctx: {},
      }),
    ).toBe(AVAILABILITY_STATUS_AVAILABLE.label)

    expect(
      formatCustomizationValue({
        path: 'actions.0.available',
        value: true,
        field: undefined,
        ctx: {},
      }),
    ).toBe(AVAILABILITY_STATUS_AVAILABLE.label)

    expect(
      formatCustomizationValue({
        path: 'actions.0.available',
        value: false,
        field: undefined,
        ctx: {},
      }),
    ).toBe(AVAILABILITY_STATUS_UNAVAILABLE.label)
  })
})

describe('formatCustomizationValue reference labels', () => {
  it('shows content-type unavailable copy when resolveOptionLabel returns undefined', () => {
    const field: ComboboxFieldConfig = {
      type: 'combobox',
      name: 'classes',
      label: 'Classes',
      contentTypeKey: 'classes',
      options: [],
      resolveOptionLabel: () => undefined,
    }

    const formatted = formatCustomizationValue({
      path: 'classes',
      value: missingClassSlug,
      field,
      ctx: {},
    })

    expect(formatted).toBe(formatCustomizationReferenceUnavailable('classes'))
    expect(formatted).toBe(formatContentReferenceUnavailable('classes'))
    expect(formatted).not.toContain(missingClassSlug)
  })

  it('joins unresolved reference list entries with unavailable labels', () => {
    const field: FieldConfig = {
      type: 'chips',
      name: 'classes',
      label: 'Classes',
      contentTypeKey: 'classes',
      options: [{ value: 'druid', label: 'Druid' }],
      resolveOptionLabel: (value) => (value === 'druid' ? 'Druid' : undefined),
    }

    const formatted = formatCustomizationValue({
      path: 'classes',
      value: ['druid', missingClassSlug],
      field,
      ctx: {},
    })

    expect(formatted).toBe(`Druid, ${formatCustomizationReferenceUnavailable('classes')}`)
    expect(formatted).not.toContain(missingClassSlug)
  })

  it('uses spell catalog presentation for unresolved spellIds without raw ids', () => {
    const tieflingHoldPersonId = 'srd-cc-5.2.1:hold-person'
    const ctx = buildSpellCtx('ready')
    const field: ComboboxFieldConfig = {
      type: 'combobox',
      name: 'spellIds',
      label: 'Spells',
      options: [],
      resolveOptionLabel: (spellId) => spellReferencePresentationFromCtx(ctx).displayName(spellId),
    }

    const formatted = formatCustomizationValue({
      path: 'heritage.options.0.grants.0.spellIds',
      value: tieflingHoldPersonId,
      field,
      ctx,
    })

    expect(formatted).toMatch(/spell reference unavailable/i)
    expect(formatted).not.toBe(tieflingHoldPersonId)
  })
})

describe('formatCustomizationValue rich text', () => {
  it('strips HTML when the field type is richText', () => {
    const field: FieldConfig = { type: 'richtext', name: 'description', label: 'Description' }
    expect(
      formatCustomizationValue({
        path: 'description',
        value: '<p>TODO: Balance, agility, and acrobatic feats in difficult situations.</p>',
        field,
        ctx: {},
      }),
    ).toBe('TODO: Balance, agility, and acrobatic feats in difficult situations.')
  })

  it('strips HTML-looking strings even when the field is missing or not richText', () => {
    expect(
      formatCustomizationValue({
        path: 'description',
        value: '<p>Animated bones that serve necromancers and dark powers.</p>',
        field: undefined,
        ctx: {},
      }),
    ).toBe('Animated bones that serve necromancers and dark powers.')

    expect(
      formatCustomizationValue({
        path: 'notes',
        value: '<p>Animated bones that serve necromancers and dark powers.</p>',
        field: { type: 'textarea', name: 'notes', label: 'Notes' },
        ctx: {},
      }),
    ).toBe('Animated bones that serve necromancers and dark powers.')
  })
})
