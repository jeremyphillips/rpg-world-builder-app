import { useEffect } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FormItems } from '@rpg/ui/form'
import { FormProvider, useForm, type UseFormReturn } from 'react-hook-form'
import { beforeAll, describe, expect, it } from 'vitest'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'

import type { ContentFormCtx } from '../../../../lib/forms/registry/content-form-registry'
import { SAVING_THROW_DC_SOURCE_LABEL } from '../../../../lib/forms/mechanics/save-authoring/saving-throw-field-copy'
import { SPELLCASTING_ABILITY_FIELD_LABEL } from '../../../../lib/forms/mechanics/save-authoring/ability-reference/spellcasting-ability-field-copy'
import { getSaveMethodDcSourceKindLabel } from '@rpg/contracts'

import { MONSTER_ATTACK_BONUS_LABEL } from '../detail-fields/monster-action-mechanic-labels'
import { MONSTER_SAVE_DC_ABILITY_LABEL } from '../detail-fields/monster-action-mechanic-labels'
import { monsterFormTestValues } from '../../form/__tests__/fixtures/monster-form-test-values'
import type { MonsterFormValues } from '../../form/monster-form-values'
import { monsterActionDetailFields } from '../detail-fields/monster-action-detail-fields'
import type { MonsterActionDraftRow } from '../draft/monster-action-presets'

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => {}
    HTMLElement.prototype.releasePointerCapture = () => {}
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {}
  }
})

const SPELLCASTING_ABILITY_LABEL = SPELLCASTING_ABILITY_FIELD_LABEL
const SHARED_CASTING_LABEL = 'Shared Fire Breath'
const FIXED_DC_LABEL = getSaveMethodDcSourceKindLabel('fixed')
const ABILITY_DC_LABEL = getSaveMethodDcSourceKindLabel('ability')
const ctx = {
  damageTypeVocabulary: buildSeedDamageTypeVocabulary(),
} as ContentFormCtx

const sharedCastingOptions = [{ value: 'breath', label: SHARED_CASTING_LABEL }]

function draftAction(action: {
  id: string
  kind: MonsterActionDraftRow['kind']
  name: string
  spells?: []
}): MonsterActionDraftRow {
  return action as unknown as MonsterActionDraftRow
}

function Host({
  action,
  formRef,
}: {
  action: MonsterActionDraftRow
  formRef: { current: UseFormReturn<MonsterFormValues> | null }
}) {
  const form = useForm<MonsterFormValues>({
    defaultValues: monsterFormTestValues({
      name: 'Ability source test',
      challengeRating: '5',
      actions: [action] as MonsterFormValues['actions'],
    }),
    shouldUnregister: true,
  })
  useEffect(() => {
    formRef.current = form
  })
  return (
    <FormProvider {...form}>
      <FormItems
        items={monsterActionDetailFields({
          ctx,
          action,
          section: 'actions',
          namePrefix: 'actions.0',
          equipmentOptions: [],
          sharedCastingOptions,
        })}
        idPrefix="action"
        namePrefix="actions.0"
      />
    </FormProvider>
  )
}

async function choose(
  user: ReturnType<typeof userEvent.setup>,
  comboboxName: string,
  optionName: string | RegExp,
) {
  await user.click(screen.getByRole('combobox', { name: comboboxName }))
  const option = await screen.findByRole('option', { name: optionName })
  await user.click(option)
}

describe('monster ability calculation fields', () => {
  it('toggles attack proficiency without changing reference', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(
      <Host
        action={draftAction({
          id: 'acid',
          kind: 'attack',
          name: 'Acid spit',
        })}
        formRef={formRef}
      />,
    )

    expect(screen.getByRole('combobox', { name: 'Ability' })).toBeInTheDocument()
    await choose(user, 'Ability', /^Strength/)
    await user.click(screen.getByRole('button', { name: /Include proficiency bonus/ }))
    expect(formRef.current?.getValues('actions.0.bonusSource.proficient')).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Remove proficiency bonus' }))
    expect(formRef.current?.getValues('actions.0.bonusSource.proficient')).toBe(false)
    await choose(user, 'Ability', /Constitution/)
    expect(formRef.current?.getValues('actions.0.bonusSource.reference')).toEqual({
      kind: 'ability',
      ability: 'con',
    })
    expect(formRef.current?.getValues('actions.0.bonusSource.proficient')).toBe(false)
  })

  it('switches save DC between fixed and ability-based', async () => {
    const user = userEvent.setup()
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(
      <Host
        action={draftAction({ id: 'breath', kind: 'save', name: 'Fire breath' })}
        formRef={formRef}
      />,
    )

    await choose(user, SAVING_THROW_DC_SOURCE_LABEL, ABILITY_DC_LABEL)
    expect(formRef.current?.getValues('actions.0.resolution.method.dcSource.proficient')).toBe(true)
    await choose(user, MONSTER_SAVE_DC_ABILITY_LABEL, /Constitution/)
    await user.click(screen.getByRole('button', { name: 'Remove proficiency bonus' }))
    expect(formRef.current?.getValues('actions.0.resolution.method.dcSource')).toMatchObject({
      kind: 'ability',
      reference: { kind: 'ability', ability: 'con' },
      proficient: false,
    })

    await choose(user, SAVING_THROW_DC_SOURCE_LABEL, FIXED_DC_LABEL)
    expect(
      screen.queryByRole('combobox', { name: MONSTER_SAVE_DC_ABILITY_LABEL }),
    ).not.toBeInTheDocument()
    expect(formRef.current?.getValues('actions.0.resolution.method.dcSource')).toMatchObject({
      kind: 'fixed',
    })
    expect(
      formRef.current?.getValues('actions.0.resolution.method.dcSource.reference'),
    ).toBeUndefined()

    await choose(user, SAVING_THROW_DC_SOURCE_LABEL, ABILITY_DC_LABEL)
    expect(screen.getByRole('button', { name: 'Remove proficiency bonus' })).toBeInTheDocument()
    expect(formRef.current?.getValues('actions.0.resolution.method.dcSource.proficient')).toBe(true)
  })

  it('renders a spell action casting slot without save DC mode select', () => {
    const formRef: { current: UseFormReturn<MonsterFormValues> | null } = { current: null }
    render(
      <Host
        action={draftAction({ id: 'cast', kind: 'spell', name: 'Spellcasting', spells: [] })}
        formRef={formRef}
      />,
    )

    expect(screen.getByRole('combobox', { name: SPELLCASTING_ABILITY_LABEL })).toBeInTheDocument()
    expect(
      screen.queryByRole('combobox', { name: MONSTER_ATTACK_BONUS_LABEL }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('combobox', { name: SAVING_THROW_DC_SOURCE_LABEL }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: ABILITY_DC_LABEL })).not.toBeInTheDocument()
  })
})
