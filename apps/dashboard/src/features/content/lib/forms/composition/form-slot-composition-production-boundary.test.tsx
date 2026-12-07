import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  characterBuilderValidationMessages,
  createEmptyCharacterBuilderDraft,
  formatFieldMessage,
  systemDefaultArmorClassRules,
  weaponRangeSchema,
} from '@rpg/contracts'
import { Form, type FormItem } from '@rpg/ui/form'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { IdentityNameField } from '@/features/character/components/builder/steps/identity/identity-name-field'
import { createStandaloneBuilderContextFixture } from '@/features/character/lib/fixtures/character-builder-fixtures'
import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'
import type { MonsterActionDraftRow } from '@/features/content/monsters/lib/actions/draft/monster-action-presets'
import { monsterActionDetailFields } from '@/features/content/monsters/lib/actions/detail-fields/monster-action-detail-fields'
import {
  MONSTER_ACTION_DISTANCE_SECTION_LEGEND,
  MONSTER_ACTION_REACH_FIELD_LABEL,
} from '@/features/content/monsters/lib/actions/detail-fields/monster-action-mechanic-labels'
import {
  resolveMonsterCreateDefaultValues,
  type MonsterFormValues,
} from '@/features/content/monsters/lib/form/monster-form-values'
import { monsterArmorClassFields } from '@/features/content/monsters/lib/statistics/monster-armor-class-fields'
import { ATTACK_RANGE_NORMAL_FIELD_LABEL } from '@/features/content/lib/forms/fields/weapon-attack-range-form-fields'

import type { ContentFormCtx } from '../registry/content-form-registry'

function labelToControlDistance(label: string): number {
  const labelNode = screen.getByText(label)
  const participant =
    labelNode.closest('[data-field-row-participant]') ?? labelNode.closest('.ui-field')
  const controlRegion = participant?.querySelector(
    '[data-field-control-region]',
  ) as HTMLElement | null
  if (!participant || !controlRegion) return NaN
  const headingRegion =
    participant.querySelector('[data-field-heading-region]') ??
    labelNode.closest('[data-field-label-region]')
  const labelBottom = (headingRegion ?? labelNode).getBoundingClientRect().bottom
  const controlTop = controlRegion.getBoundingClientRect().top
  return Math.round(controlTop - labelBottom)
}

function findDistanceSectionGroup(items: FormItem[]): FormItem | undefined {
  return items.find(
    (item) =>
      'kind' in item &&
      item.kind === 'group' &&
      'heading' in item &&
      item.heading?.label === MONSTER_ACTION_DISTANCE_SECTION_LEGEND,
  )
}

const armorClassCtx = {
  equipmentCatalogStatus: 'ready',
  equipmentCatalogById: new Map(),
  skillCatalogStatus: 'ready',
  armorClassRules: systemDefaultArmorClassRules(),
} satisfies ContentFormCtx

const monsterActionCtx = {
  damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
} as ContentFormCtx

describe('form slot composition production boundary (FC-P3-02)', () => {
  it('matches identity name control slot label rhythm and focuses the control id on invalid submit', async () => {
    const buildContext = createStandaloneBuilderContextFixture()
    const draft = createEmptyCharacterBuilderDraft()
    const schema = z.object({
      baseline: z.string().optional(),
      name: z
        .string()
        .trim()
        .min(1, formatFieldMessage(characterBuilderValidationMessages.nameRequired())),
    })

    const fields: FormItem[] = [
      { type: 'text', name: 'baseline', label: 'Baseline label' },
      {
        kind: 'row',
        fields: [
          {
            kind: 'slot',
            composition: 'control',
            name: '_identityNameField',
            boundNames: ['name'],
            heading: { label: 'Character name' },
            required: true,
            chrome: { variant: 'none' },
            width: 'full',
            render: () => <IdentityNameField buildContext={buildContext} draft={draft} />,
          },
        ],
      },
    ]

    render(
      <Form
        id="identity-composition"
        schema={schema}
        fields={fields}
        defaultValues={{ baseline: 'ok', name: '' }}
        onSubmit={vi.fn()}
        density="comfortable"
        footer={<button type="submit">Continue</button>}
      />,
    )

    const baselineGap = labelToControlDistance('Baseline label')
    const identityGap = labelToControlDistance('Character name')
    expect(identityGap).toBe(baselineGap)

    const control = screen.getByRole('textbox', { name: 'Character name' })
    expect(control).toHaveAttribute('id', 'identity-composition-_identityNameField')

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(control).toHaveFocus()
  })

  it('matches attackRangeCluster first-field label rhythm against a sibling schema field', () => {
    const attackAction = {
      id: 'slash',
      kind: 'attack',
      name: 'Slash',
    } as MonsterActionDraftRow
    const detailFields = monsterActionDetailFields({
      ctx: monsterActionCtx,
      action: attackAction,
      section: 'actions',
      namePrefix: 'actions.0',
      equipmentOptions: [],
      sharedCastingOptions: [],
    })
    const modesField = detailFields.find((item) => 'name' in item && item.name === 'modes')
    const distanceGroup = findDistanceSectionGroup(detailFields)
    if (!modesField || !distanceGroup) {
      throw new Error('expected modes and distance group fields from production builders')
    }

    const schema = z.object({
      modes: z.array(z.string()).min(1),
      reach: z.number().optional(),
      range: weaponRangeSchema,
    })

    render(
      <Form
        schema={schema}
        fields={[modesField, distanceGroup]}
        defaultValues={{ modes: ['melee', 'ranged'], reach: 5, range: { normal: 60 } }}
        onSubmit={vi.fn()}
        density="comfortable"
      />,
    )

    const reachGap = labelToControlDistance(MONSTER_ACTION_REACH_FIELD_LABEL)
    const normalGap = labelToControlDistance(ATTACK_RANGE_NORMAL_FIELD_LABEL)
    expect(normalGap).toBe(reachGap)
  })

  it('renders armorClass.preview content slot without a field heading region', async () => {
    const defaults = resolveMonsterCreateDefaultValues()
    const { container } = render(
      <Form<MonsterFormValues>
        schema={z.custom<MonsterFormValues>(() => true)}
        fields={monsterArmorClassFields(armorClassCtx)}
        defaultValues={{
          ...defaults,
          abilityScores: { ...defaults.abilityScores, dex: 16 },
        }}
        onSubmit={vi.fn()}
      />,
    )

    const previewRegion = await waitFor(() => {
      const panel = container.querySelector('.ui-inset-panel')
      if (!panel) throw new Error('expected armor class preview inset panel')
      return panel
    })

    expect(previewRegion.querySelector('.ui-field__heading')).toBeNull()
  })
})
