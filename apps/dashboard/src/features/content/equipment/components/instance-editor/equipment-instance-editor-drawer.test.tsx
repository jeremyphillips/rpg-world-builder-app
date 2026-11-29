import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMagicPropertyDefinitionProvider } from '@rpg/catalog/magic-properties'
import type { EquipmentInstance } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'
import { pickEquipment } from '@/test/fixtures/pick'

import { EquipmentInstanceEditorDrawer } from './equipment-instance-editor-drawer'

const rulesetId = 'srd-cc-5.2.1'
const dagger = pickEquipment('dagger')
const leather = pickEquipment('leather-armor')
const onHitPropertyId = `${rulesetId}:weapon-on-hit-effects`

describe('EquipmentInstanceEditorDrawer', () => {
  it('prompts to discard when Cancel is clicked with a dirty session', async () => {
    const user = userEvent.setup()
    const provider = createMagicPropertyDefinitionProvider(rulesetId)
    const sourceEntry = {
      entryId: 'e1',
      equipmentId: dagger.id,
      quantity: 1,
      equipped: true,
    }

    render(
      <EquipmentInstanceEditorDrawer
        open
        onOpenChange={() => undefined}
        sourceEntry={sourceEntry}
        entries={[sourceEntry]}
        catalogItem={dagger}
        rulesetId={rulesetId}
        definitions={provider}
        subjectNoun="creature"
        onCommit={() => undefined}
      />,
    )

    await user.click(screen.getByRole('switch', { name: /magical/i }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.getByRole('heading', { name: 'Discard changes?' })).toBeInTheDocument()
  })

  it('shows the catalog item in the header subject band', () => {
    const provider = createMagicPropertyDefinitionProvider(rulesetId)
    const sourceEntry = {
      entryId: 'e1',
      equipmentId: dagger.id,
      quantity: 1,
      equipped: false,
      customName: 'Bright blade',
    }

    render(
      <EquipmentInstanceEditorDrawer
        open
        onOpenChange={() => undefined}
        sourceEntry={sourceEntry}
        entries={[sourceEntry]}
        catalogItem={dagger}
        rulesetId={rulesetId}
        definitions={provider}
        subjectNoun="creature"
        onCommit={() => undefined}
      />,
    )

    expect(screen.getByText('Bright blade')).toBeInTheDocument()
    expect(screen.queryByText(dagger.name)).not.toBeInTheDocument()
  })

  it('keeps an armor enhancement bonus positive and explains descending Armor Class', async () => {
    const user = userEvent.setup()
    const provider = createMagicPropertyDefinitionProvider(rulesetId)
    const sourceEntry = {
      entryId: 'e1',
      equipmentId: leather.id,
      quantity: 1,
      equipped: true,
    }

    render(
      <EquipmentInstanceEditorDrawer
        open
        onOpenChange={() => undefined}
        sourceEntry={sourceEntry}
        entries={[sourceEntry]}
        catalogItem={leather}
        rulesetId={rulesetId}
        definitions={provider}
        subjectNoun="creature"
        armorClassRules={{ mode: 'descending', base: 10 }}
        onCommit={() => undefined}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add adjustment' }))
    await user.click(screen.getByRole('radio', { name: /Armor Class/ }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(screen.getByText('A positive enhancement lowers Armor Class.')).toBeInTheDocument()
    expect(screen.getByLabelText('Modifier')).toHaveValue('1')
  })

  it('opens the nested on-hit form from browse without marking the session dirty', async () => {
    const user = userEvent.setup()
    const provider = createMagicPropertyDefinitionProvider(rulesetId)
    const sourceEntry = {
      entryId: 'e1',
      equipmentId: dagger.id,
      quantity: 1,
      equipped: true,
      magical: true,
    }

    render(
      <EquipmentInstanceEditorDrawer
        open
        onOpenChange={() => undefined}
        sourceEntry={sourceEntry}
        entries={[sourceEntry]}
        catalogItem={dagger}
        rulesetId={rulesetId}
        definitions={provider}
        subjectNoun="creature"
        damageTypeVocabulary={buildSeedDamageTypeVocabulary()}
        onCommit={() => undefined}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add magic property' }))
    const onHitRow = screen.getByText('On-hit effects').closest('li')
    if (!onHitRow) throw new Error('expected on-hit browse row')
    await user.click(within(onHitRow).getByRole('button', { name: 'Add' }))

    expect(screen.getByRole('heading', { name: 'Configure on-hit effects' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save on-hit effects' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add effect' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('heading', { name: 'Edit weapon' })).toBeInTheDocument()
    expect(screen.queryByText('On-hit effects')).not.toBeInTheDocument()
  })

  it('saves on-hit effects from browse onto the session draft', async () => {
    const user = userEvent.setup()
    const provider = createMagicPropertyDefinitionProvider(rulesetId)
    const sourceEntry = {
      entryId: 'e1',
      equipmentId: dagger.id,
      quantity: 1,
      equipped: true,
      magical: true,
    }
    let committed: EquipmentInstance[] | undefined

    render(
      <EquipmentInstanceEditorDrawer
        open
        onOpenChange={() => undefined}
        sourceEntry={sourceEntry}
        entries={[sourceEntry]}
        catalogItem={dagger}
        rulesetId={rulesetId}
        definitions={provider}
        subjectNoun="creature"
        damageTypeVocabulary={buildSeedDamageTypeVocabulary()}
        onCommit={(next) => {
          committed = next
        }}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Add magic property' }))
    const onHitRow = screen.getByText('On-hit effects').closest('li')
    if (!onHitRow) throw new Error('expected on-hit browse row')
    await user.click(within(onHitRow).getByRole('button', { name: 'Add' }))
    await user.click(screen.getByRole('button', { name: 'Save on-hit effects' }))

    expect(screen.getByText('On-hit effects')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(committed?.[0]?.magicProperties).toEqual([
      {
        kind: 'preset',
        propertyId: onHitPropertyId,
      },
    ])
  })

  itAxe('has no axe accessibility violations in main mode', async () => {
    const provider = createMagicPropertyDefinitionProvider(rulesetId)
    const sourceEntry = {
      entryId: 'e1',
      equipmentId: dagger.id,
      quantity: 1,
      equipped: true,
    }
    const { container } = render(
      <EquipmentInstanceEditorDrawer
        open
        onOpenChange={() => undefined}
        sourceEntry={sourceEntry}
        entries={[sourceEntry]}
        catalogItem={dagger}
        rulesetId={rulesetId}
        definitions={provider}
        subjectNoun="creature"
        onCommit={() => undefined}
      />,
    )

    await expectNoAxeViolations(container)
  })
})
