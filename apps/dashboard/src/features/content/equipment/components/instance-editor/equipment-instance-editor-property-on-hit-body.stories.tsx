import type { Meta, StoryObj } from '@storybook/react-vite'

import { buildSeedDamageTypeVocabulary } from '@/features/vocabulary'

import type { EquipmentEditorMode } from '../../lib/instance-editor/equipment-editor-types'
import { EquipmentInstanceEditorPropertyOnHitBody } from './equipment-instance-editor-property-on-hit-body'

const defaultMode: Extract<EquipmentEditorMode, { kind: 'propertyOnHit' }> = {
  kind: 'propertyOnHit',
  propertyId: 'srd-cc-5.2.1:weapon-on-hit-effects',
  returnTo: 'main',
  formValues: {
    onHit: {
      effects: [
        {
          kind: 'damage',
          roll: { dice: { count: 1, faces: 6 } },
          damageType: 'fire',
        },
      ],
    },
  },
}

function PropertyOnHitFormHost({
  mode = defaultMode,
}: {
  mode?: Extract<EquipmentEditorMode, { kind: 'propertyOnHit' }>
}) {
  return (
    <EquipmentInstanceEditorPropertyOnHitBody
      mode={mode}
      dispatch={() => undefined}
      damageTypeVocabulary={buildSeedDamageTypeVocabulary()}
    />
  )
}

const meta = {
  title: 'Dashboard/Content/Equipment/EquipmentInstanceEditorPropertyOnHitBody',
  component: PropertyOnHitFormHost,
} satisfies Meta<typeof PropertyOnHitFormHost>

export default meta

type Story = StoryObj<typeof meta>

export const WithDamageRow: Story = {}

export const EmptyShell: Story = {
  args: {
    mode: {
      ...defaultMode,
      formValues: { onHit: { effects: [] } },
    },
  },
}
