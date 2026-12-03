import type { Dispatch } from 'react'

import { attackOnHitDraftSchema } from '@rpg/contracts'
import { Form, type FormItem } from '@rpg/ui/form'
import { z } from 'zod'

import type { DamageTypeVocabulary } from '@/features/vocabulary'

import { attackOnHitFormFields } from '../../../lib/forms/mechanics/effects/attack-on-hit-form-fields'
import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import type {
  EquipmentEditorAction,
  EquipmentEditorMode,
} from '../../lib/instance-editor/equipment-editor-types'
import type { PropertyOnHitFormValues } from '../../lib/instance-editor/equipment-property-on-hit-draft.lib'

export const EQUIPMENT_PROPERTY_ON_HIT_FORM_ID = 'equipment-property-on-hit-form'

const propertyOnHitFormSchema = z.object({
  onHit: attackOnHitDraftSchema.optional(),
})

type EditorDispatch = Dispatch<EquipmentEditorAction>

type EquipmentInstanceEditorPropertyOnHitBodyProps = {
  mode: Extract<EquipmentEditorMode, { kind: 'propertyOnHit' }>
  dispatch: EditorDispatch
  damageTypeVocabulary?: DamageTypeVocabulary
}

function buildPropertyOnHitFormFields(
  damageTypeVocabulary: DamageTypeVocabulary | undefined,
): FormItem[] {
  const ctx = { damageTypeVocabulary } satisfies Pick<ContentFormCtx, 'damageTypeVocabulary'>
  return [attackOnHitFormFields(ctx)]
}

export function EquipmentInstanceEditorPropertyOnHitBody({
  mode,
  dispatch,
  damageTypeVocabulary,
}: EquipmentInstanceEditorPropertyOnHitBodyProps) {
  return (
    <Form<PropertyOnHitFormValues>
      id={EQUIPMENT_PROPERTY_ON_HIT_FORM_ID}
      key={mode.propertyId}
      schema={propertyOnHitFormSchema}
      fields={buildPropertyOnHitFormFields(damageTypeVocabulary)}
      defaultValues={mode.formValues}
      onSubmit={(values) => dispatch({ type: 'commitPropertyOnHit', formValues: values })}
    />
  )
}
