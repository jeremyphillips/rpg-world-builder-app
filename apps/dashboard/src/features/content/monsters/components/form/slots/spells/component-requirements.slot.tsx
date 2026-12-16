import {
  normalizeOmittedSpellComponents,
  SPELL_COMPONENT_ENTRIES,
  type SpellComponentId,
} from '@rpg/contracts'
import { Checkbox } from '@rpg/ui'
import type { FormItem } from '@rpg/ui/form'
import { useFieldControlProps } from '@rpg/ui/form'
import { createElement } from 'react'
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
  componentId,
}: {
  namePrefix?: string
  boundName: string
  componentId: SpellComponentId
}) {
  const controlProps = useFieldControlProps()
  const { control, setValue } = useFormContext()
  const fieldName = resolveOmittedComponentsPath(namePrefix, boundName)
  const watched = useWatch({ control, name: fieldName })
  const omitted = readOmitted(watched)
  const checked = omitted.includes(componentId)

  const writeOmitted = (next: SpellComponentId[] | undefined) => {
    const normalized = next?.length ? normalizeOmittedSpellComponents(next) : undefined
    setValue(fieldName as never, normalized as never, MONSTER_FORM_WRITE_OPTIONS)
  }

  return (
    <Checkbox
      id={controlProps.id}
      aria-describedby={controlProps['aria-describedby']}
      aria-invalid={controlProps['aria-invalid']}
      disabled={controlProps.disabled}
      checked={checked}
      onCheckedChange={(nextChecked) => {
        const selected = new Set(omitted)
        if (nextChecked === true) selected.add(componentId)
        else selected.delete(componentId)
        const next = normalizeOmittedSpellComponents([...selected])
        writeOmitted(next.length > 0 ? next : undefined)
      }}
    />
  )
}

function renderOmissionCheckboxControlSlot(
  componentId: SpellComponentId,
  boundName: string,
  ctx: { namePrefix?: string },
) {
  return createElement(MonsterSpellComponentOmissionCheckboxControlSlot, {
    namePrefix: ctx.namePrefix,
    boundName,
    componentId,
  })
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
      kind: 'row',
      spacing: 'compact',
      fields: [
        {
          kind: 'slot',
          composition: 'control',
          name: '_omittedSpellComponent_verbal',
          boundNames: [boundName],
          labelPosition: 'inline',
          heading: { label: SPELL_COMPONENT_ENTRIES.verbal.label },
          render: (ctx) => renderOmissionCheckboxControlSlot('verbal', boundName, ctx),
        },
        {
          kind: 'slot',
          composition: 'control',
          name: '_omittedSpellComponent_somatic',
          boundNames: [boundName],
          labelPosition: 'inline',
          heading: { label: SPELL_COMPONENT_ENTRIES.somatic.label },
          render: (ctx) => renderOmissionCheckboxControlSlot('somatic', boundName, ctx),
        },
        {
          kind: 'slot',
          composition: 'control',
          name: '_omittedSpellComponent_material',
          boundNames: [boundName],
          labelPosition: 'inline',
          heading: { label: SPELL_COMPONENT_ENTRIES.material.label },
          render: (ctx) => renderOmissionCheckboxControlSlot('material', boundName, ctx),
        },
      ],
    },
  ]
}
