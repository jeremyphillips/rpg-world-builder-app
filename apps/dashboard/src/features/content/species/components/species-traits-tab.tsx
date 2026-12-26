import { useCallback, useEffect, useMemo } from 'react'
import { useController, useFormContext, useWatch } from 'react-hook-form'

import { creatureTraitTemplateSenseId } from '@rpg/contracts'

import {
  createSaveTraitRow,
  creatureTraitTemplateRow,
} from '../../lib/creature-traits/creature-trait-add-menu'
import { FormEmbeddedMasterDetailEditor } from '../../components/master-detail'
import { useMasterDetailArray } from '../../lib/master-detail/field-array/use-master-detail-array'
import type { ContentFormCtx } from '../../lib/forms/registry/content-form-registry'
import { type TraitRowForm } from '../lib/species-trait-form-schema'
import { traitItemFields } from '../lib/species-trait-form-fields'
import { TRAIT_MASTER_DETAIL_ITEM_NOUN } from '../lib/species-trait-form-labels'
import { createSpeciesTraitRowTitleConfig } from '../lib/species-trait-row-title'
import { traitItemDefaultValues } from '../lib/species-trait-form-values'
import { useSpeciesTraitFacingHost } from '../../facing/use-species-trait-facing-host'
import { speciesHostRowIdForAcquisitionSelection } from '../../lib/acquisition'
import { useSpeciesTraitAcquisition } from './species-trait-add-menu'

const TRAITS_FIELD_NAME = 'traits'

function SpeciesTraitRowRegistration({ index }: { index: number }) {
  const prefix = `${TRAITS_FIELD_NAME}.${index}`
  useController({ name: `${prefix}.id`, shouldUnregister: false })
  useController({ name: `${prefix}.kind`, shouldUnregister: false })
  useController({ name: `${prefix}.name`, shouldUnregister: false })
  useController({ name: `${prefix}.resolution`, shouldUnregister: false })
  useController({ name: `${prefix}.available`, shouldUnregister: false })
  useController({ name: `${prefix}.grantGroups`, shouldUnregister: false })
  useController({ name: `${prefix}.overrideDisplay`, shouldUnregister: false })
  return null
}

/** Keeps trait row identity and save resolution registered when detail fields mount with `shouldUnregister`. */
export function SpeciesTraitRowRegistrations() {
  const form = useFormContext()
  const traits = form.watch(TRAITS_FIELD_NAME) as unknown[] | undefined
  const rowCount = Array.isArray(traits) ? traits.length : 0

  useEffect(() => {
    form.register(TRAITS_FIELD_NAME, { shouldUnregister: false })
  }, [form])

  return (
    <>
      {Array.from({ length: rowCount }, (_, index) => (
        <SpeciesTraitRowRegistration key={index} index={index} />
      ))}
    </>
  )
}

export interface SpeciesTraitsTabProps {
  formCtx: ContentFormCtx
}

function defaultTemplateTraitId(templateId: string): string {
  return creatureTraitTemplateSenseId(templateId) ?? templateId
}

/**
 * Master-detail editor for the species `traits` field array: a selectable list
 * on the left, the selected trait's form on the right. Renders directly into
 * the parent form via `useFieldArray`, so global save and validation are
 * unchanged from the previous inline array.
 */
export function SpeciesTraitsTab({ formCtx }: SpeciesTraitsTabProps) {
  const fields = useMemo(() => traitItemFields(formCtx), [formCtx])
  const rowTitle = useMemo(() => createSpeciesTraitRowTitleConfig(), [])
  const makeItemDefaults = useCallback(() => traitItemDefaultValues(fields), [fields])
  const editor = useMasterDetailArray(TRAITS_FIELD_NAME, makeItemDefaults)
  const traits = (useWatch({ name: TRAITS_FIELD_NAME }) as TraitRowForm[] | undefined) ?? []

  const resolveFieldSections = useCallback(
    () => ({
      primary: traitItemFields(formCtx),
    }),
    [formCtx],
  )

  const facing = useSpeciesTraitFacingHost({
    fieldName: TRAITS_FIELD_NAME,
    selectedIndex: editor.selectedIndex,
    hostId: 'species-traits',
    formCtx,
  })

  const acquisition = useSpeciesTraitAcquisition({
    label: 'Add trait',
    formCtx,
    traits,
    onAcquire: (choice) => {
      if (choice.type === 'custom') {
        editor.appendRow(makeItemDefaults())
        return
      }
      if (choice.type === 'save') {
        editor.appendRow({
          ...makeItemDefaults(),
          ...createSaveTraitRow(defaultTemplateTraitId('save-trait')),
          kind: 'save',
        })
        return
      }
      if (choice.type === 'family') {
        const hostRowId = speciesHostRowIdForAcquisitionSelection(choice.selection)
        const row = choice.selection.createDraft(hostRowId)
        editor.appendRow({
          ...makeItemDefaults(),
          ...row,
        })
        return
      }
      const traitId = defaultTemplateTraitId(choice.templateId)
      editor.appendRow({
        ...makeItemDefaults(),
        ...creatureTraitTemplateRow(choice.templateId, traitId),
        templateId: choice.templateId,
      })
    },
  })

  return (
    <>
      <SpeciesTraitRowRegistrations />
      <FormEmbeddedMasterDetailEditor
        editor={editor}
        formCtx={formCtx}
        fieldName={TRAITS_FIELD_NAME}
        itemFields={fields}
        itemNoun={TRAIT_MASTER_DETAIL_ITEM_NOUN}
        listTitle="Traits"
        ariaLabel="Traits"
        addLabel="Add trait"
        idPrefix="species-trait"
        acquisition={acquisition}
        rowTitle={rowTitle}
        resolveFieldSections={resolveFieldSections}
        facing={facing}
        access={{ kind: 'availability', fieldName: 'available' }}
      />
    </>
  )
}
