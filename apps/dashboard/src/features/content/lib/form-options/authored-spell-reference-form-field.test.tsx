import { render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { SPELL_REFERENCE_DISPLAY_MESSAGES, buildContentPurposeSelectors } from '@rpg/contracts'
import { Form, type FormItem } from '@rpg/ui/form'

import { pickSpell } from '../fixtures/pick'
import { makeSpell } from '@/test/fixtures/factories/spell'
import { getContentTypeCollectionLabel } from '../content-type-labels'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import {
  formatGrantRowSummary,
  grantArrayFields,
  resolveGrantRowPresentation,
} from '../forms/grants/grant-form-fields'
import {
  GRANT_ROW_TYPE_LABELS,
  GRANT_TYPE_LABELS,
  GRANT_TYPES,
} from '../forms/grants/grant-form-schema'
import { buildGrantEquipmentReferencePresentationFromAuthoring } from '../forms/grants/grant-row-presentation.lib'

import {
  authoredSpellReferenceComboboxField,
  spellReferencePresentationFromCtx,
} from './content-field-option.lib'

const tieflingHoldPersonId = 'srd-cc-5.2.1:hold-person'
const holdPerson = makeSpell({
  id: tieflingHoldPersonId,
  slug: 'hold-person',
  name: 'Hold Person',
  level: 2,
  status: 'published',
})
const fireBolt = pickSpell('fire-bolt')

function buildGrantSpellCtx(input: {
  spellCatalogStatus: ContentFormCtx['spellCatalogStatus']
  catalogSpells: Parameters<typeof buildContentPurposeSelectors>[0]
  pickerSpells: Parameters<typeof buildContentPurposeSelectors>[0]
}): ContentFormCtx {
  return {
    spellCatalogStatus: input.spellCatalogStatus,
    spellCatalogById: new Map(input.catalogSpells.map((spell) => [spell.id, spell])),
    options: {
      spells: buildContentPurposeSelectors(input.pickerSpells),
    },
  } as ContentFormCtx
}

function grantSpellHeaderContextFromCtx(ctx: ContentFormCtx) {
  return {
    rowLabels: GRANT_ROW_TYPE_LABELS,
    resolveDamageTypeLabel: () => undefined,
    resolveLanguageLabel: () => undefined,
    resolveSenseLabel: () => undefined,
    equipmentReferences: buildGrantEquipmentReferencePresentationFromAuthoring({
      status: 'ready',
      scope: { rulesetId: 'srd-cc-5.2.1', campaignId: 'campaign-1' },
      equipmentById: new Map(),
    }),
    resolveSkillName: () => 'Skill proficiency reference unavailable',
    spellReferences: spellReferencePresentationFromCtx(ctx),
  }
}

describe('spellReferencePresentationFromCtx', () => {
  it('resolves names from spellCatalogById when the picker catalog is narrower', () => {
    const ctx = buildGrantSpellCtx({
      spellCatalogStatus: 'ready',
      catalogSpells: [holdPerson],
      pickerSpells: [fireBolt],
    })
    const presentation = spellReferencePresentationFromCtx(ctx)

    expect(presentation.displayName(tieflingHoldPersonId)).toBe(holdPerson.name)
  })

  it('resolves names from spellCatalogById when picker and catalog share the same spells', () => {
    const ctx = buildGrantSpellCtx({
      spellCatalogStatus: 'ready',
      catalogSpells: [holdPerson, fireBolt],
      pickerSpells: [holdPerson, fireBolt],
    })
    const presentation = spellReferencePresentationFromCtx(ctx)

    expect(presentation.displayName(tieflingHoldPersonId)).toBe(holdPerson.name)
  })

  it.each([
    ['pending', SPELL_REFERENCE_DISPLAY_MESSAGES.catalogLoading] as const,
    ['error', SPELL_REFERENCE_DISPLAY_MESSAGES.catalogError] as const,
    ['ready', SPELL_REFERENCE_DISPLAY_MESSAGES.unknownSpell] as const,
  ])('uses %s catalog lifecycle copy for unresolved ids', (status, message) => {
    const ctx = buildGrantSpellCtx({
      spellCatalogStatus: status,
      catalogSpells: status === 'ready' ? [fireBolt] : [holdPerson, fireBolt],
      pickerSpells: [fireBolt],
    })

    expect(spellReferencePresentationFromCtx(ctx).displayName(tieflingHoldPersonId)).toBe(message)
  })
})

describe('authoredSpellReferenceComboboxField', () => {
  it('wires resolveOptionLabel from spell catalog presentation', () => {
    const ctx = buildGrantSpellCtx({
      spellCatalogStatus: 'ready',
      catalogSpells: [holdPerson],
      pickerSpells: [fireBolt],
    })
    const field = authoredSpellReferenceComboboxField(ctx, {
      name: 'spellIds',
      label: getContentTypeCollectionLabel('spells'),
      multiple: true,
    })

    expect(field.resolveOptionLabel?.(tieflingHoldPersonId)).toBe(holdPerson.name)
    expect(field.options.map((option) => option.value)).toEqual([fireBolt.id])
    expect(field.noun?.singular).toBe('spell')
  })
})

describe('authored spell reference grant integration', () => {
  const schema = z.object({
    grants: z.array(
      z.object({
        grantType: z.literal('spells'),
        spellIds: z.array(z.string()),
        spellAbility: z.string(),
        spellCastingEnabled: z.boolean().optional(),
        spellUseLimit: z.string().optional(),
      }),
    ),
  })

  const defaultGrant = {
    grantType: 'spells' as const,
    spellIds: [tieflingHoldPersonId],
    spellAbility: 'cha',
    spellCastingEnabled: true,
    spellUseLimit: 'at-will' as const,
  }

  function renderGrantSpellField(ctx: ContentFormCtx) {
    const fields: FormItem[] = grantArrayFields(GRANT_TYPES, GRANT_TYPE_LABELS, ctx)
    return render(
      <Form
        schema={schema}
        fields={fields}
        defaultValues={{ grants: [defaultGrant] }}
        onSubmit={() => undefined}
      />,
    )
  }

  it('shows Hold Person in the combobox when the id is only in spellCatalogById', () => {
    const ctx = buildGrantSpellCtx({
      spellCatalogStatus: 'ready',
      catalogSpells: [holdPerson],
      pickerSpells: [fireBolt],
    })

    renderGrantSpellField(ctx)

    const spellsField = screen.getByRole('combobox', {
      name: getContentTypeCollectionLabel('spells'),
    })
    expect(
      within(spellsField.closest('[data-field-control-region]') ?? spellsField).getByText(
        holdPerson.name,
      ),
    ).toBeInTheDocument()
    const headerContext = grantSpellHeaderContextFromCtx(ctx)
    expect(resolveGrantRowPresentation(defaultGrant, headerContext)?.description).toContain(
      holdPerson.name,
    )
    expect(formatGrantRowSummary(defaultGrant, headerContext)).toContain(holdPerson.name)
  })

  it('transitions combobox and row header labels when the spell catalog becomes ready', async () => {
    const pendingCtx = buildGrantSpellCtx({
      spellCatalogStatus: 'pending',
      catalogSpells: [holdPerson],
      pickerSpells: [fireBolt],
    })
    const readyCtx = buildGrantSpellCtx({
      spellCatalogStatus: 'ready',
      catalogSpells: [holdPerson],
      pickerSpells: [fireBolt],
    })

    const { rerender } = renderGrantSpellField(pendingCtx)

    expect(
      screen.getAllByText(SPELL_REFERENCE_DISPLAY_MESSAGES.catalogLoading).length,
    ).toBeGreaterThan(0)
    expect(
      formatGrantRowSummary(defaultGrant, grantSpellHeaderContextFromCtx(pendingCtx)),
    ).toContain(SPELL_REFERENCE_DISPLAY_MESSAGES.catalogLoading)

    rerender(
      <Form
        schema={schema}
        fields={grantArrayFields(GRANT_TYPES, GRANT_TYPE_LABELS, readyCtx)}
        defaultValues={{ grants: [defaultGrant] }}
        onSubmit={() => undefined}
      />,
    )

    await waitFor(() => {
      const spellsField = screen.getByRole('combobox', {
        name: getContentTypeCollectionLabel('spells'),
      })
      expect(
        within(spellsField.closest('[data-field-control-region]') ?? spellsField).getByText(
          holdPerson.name,
        ),
      ).toBeInTheDocument()
    })
    expect(formatGrantRowSummary(defaultGrant, grantSpellHeaderContextFromCtx(readyCtx))).toContain(
      holdPerson.name,
    )
  })
})
