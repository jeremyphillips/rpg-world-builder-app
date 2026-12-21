import {
  normalizeOmittedSpellComponents,
  SPELL_COMPONENT_ENTRIES,
  type SpellComponentId,
} from '@rpg/contracts'
import { Checkbox } from '@rpg/ui'
import type { FormItem } from '@rpg/ui/form'
import { useFieldControlProps } from '@rpg/ui/form'
import { useFormContext, useWatch } from 'react-hook-form'

import { MONSTER_FORM_WRITE_OPTIONS } from '../../../../lib/form/monster-form-write-options'
import { MONSTER_SPELL_COMPONENT_OMISSION_HINT } from '../../../../lib/actions/spell/monster-spell-form-labels'

function readOmitted(value: unknown): SpellComponentId[] {
  if (!Array.isArray(value)) return []
  return normalizeOmittedSpellComponents(value as SpellComponentId[])
}

function resolveOmittedComponentsPath(namePrefix: string | undefined, boundName: string): string {
  return namePrefix ? `${namePrefix}.${boundName}` : boundName
}

export function MonsterSpellComponentOmissionCheckboxControlSlot({
  namePrefix,
  boundName,
}: {
  namePrefix?: string
  boundName: string
}) {
  const controlProps = useFieldControlProps()
  const { control, setValue } = useFormContext()
  const fieldName = resolveOmittedComponentsPath(namePrefix, boundName)
  const watched = useWatch({ control, name: fieldName })
  const omitted = readOmitted(watched)

  const writeOmitted = (next: SpellComponentId[] | undefined) => {
    const normalized = next?.length ? normalizeOmittedSpellComponents(next) : undefined
    setValue(fieldName as never, normalized as never, MONSTER_FORM_WRITE_OPTIONS)
  }

  return (
    <div
      role="group"
      aria-describedby={controlProps['aria-describedby']}
      aria-invalid={controlProps['aria-invalid']}
      className="flex flex-wrap gap-3"
    >
      {(['verbal', 'somatic', 'material'] as const).map((componentId, index) => (
        <label key={componentId} className="flex items-center gap-2">
          <Checkbox
            id={index === 0 ? controlProps.id : undefined}
            disabled={controlProps.disabled}
            checked={omitted.includes(componentId)}
            onCheckedChange={(nextChecked) => {
              const selected = new Set(omitted)
              if (nextChecked === true) selected.add(componentId)
              else selected.delete(componentId)
              writeOmitted([...selected])
            }}
          />
          {SPELL_COMPONENT_ENTRIES[componentId].label}
        </label>
      ))}
    </div>
  )
}

export function monsterSpellComponentOmissionFields(boundName = 'omittedComponents'): FormItem[] {
  return [
    {
      kind: 'display',
      id: 'monster-spell-component-omission-hint',
      content: {
        variant: 'text',
        text: MONSTER_SPELL_COMPONENT_OMISSION_HINT,
        role: 'caption',
      },
    },
    {
      kind: 'slot',
      composition: 'control',
      name: '_omittedSpellComponents',
      boundNames: [boundName],
      render: (ctx) => (
        <MonsterSpellComponentOmissionCheckboxControlSlot
          namePrefix={ctx.namePrefix}
          boundName={boundName}
        />
      ),
    },
  ]
}
