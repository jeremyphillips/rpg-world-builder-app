import { useEffect } from 'react'
import type { Spell } from '@rpg/contracts'
import { Alert, Text } from '@rpg/ui'
import {
  collectActiveFormItemBindings,
  findFormItemBindingConflict,
  formatFormItemBindingConflictMessage,
  disableFormItems,
  FormItems,
  FormRhythmStack,
  type FormItem,
  type FormItemBindingConflict,
} from '@rpg/ui/form'
import { useWatch } from 'react-hook-form'

import type { FacingHostConfig } from '../../../../facing/facing-host-config.types'
import { StructuredFacingHostPanel } from '../../../../facing/structured-facing-host-panel'
import { StructuredPrimaryFieldsHostPanel } from '../../../../primary-fields-host/structured-primary-fields-host-panel'
import { MasterDetailDetailFormScope } from '../../../../lib/master-detail/detail-body/master-detail-detail-form-scope'
import type { MasterDetailInlineTitle } from '../../../../lib/master-detail/metadata/master-detail-inline-title.types'
import type { MasterDetailItemFieldSections } from '../../../../lib/master-detail/detail-body/master-detail-item-field-sections.types'
import { MASTER_DETAIL_ROW_EXCLUDED_EDIT_NOTICE } from '../../../../lib/master-detail/availability/master-detail-availability-copy'
import { wrapMasterDetailDetailFields } from '../../../../lib/master-detail/detail-body/wrap-master-detail-detail-fields'

export type { MasterDetailItemFieldSections }

export type MasterDetailSpellPicker = {
  enabled: boolean
  catalog: ReadonlyMap<string, Spell> | undefined
}

export type MasterDetailDetailBodyProps = {
  leadingItemFields?: readonly FormItem[]
  primaryItemFields: readonly FormItem[]
  facing?: FacingHostConfig
  idPrefix: string
  selectedFieldId: string
  namePrefix: string
  inlineTitleField?: MasterDetailInlineTitle['field']
  spellPicker?: MasterDetailSpellPicker
  /** When true, child fields stay mounted but read-only for excluded rows. */
  detailFieldsDisabled?: boolean
}

function DetailBodyFormItemsContent({
  items,
  idPrefix,
  selectedFieldId,
  namePrefix,
  region,
  detailFieldsDisabled = false,
}: {
  items: readonly FormItem[]
  idPrefix: string
  selectedFieldId: string
  namePrefix: string
  region: 'leading' | 'primary'
  detailFieldsDisabled?: boolean
}) {
  if (items.length === 0) return null
  const prepared = detailFieldsDisabled ? disableFormItems(items) : items
  const content = (
    <FormItems
      items={wrapMasterDetailDetailFields(prepared)}
      idPrefix={`${idPrefix}-${selectedFieldId}-${region}`}
      namePrefix={namePrefix}
    />
  )
  return detailFieldsDisabled ? (
    <fieldset disabled className="contents">
      {content}
    </fieldset>
  ) : (
    content
  )
}

function DetailBodyFormItems(props: Parameters<typeof DetailBodyFormItemsContent>[0]) {
  const content = DetailBodyFormItemsContent(props)
  if (!content) return null
  return <MasterDetailDetailFormScope>{content}</MasterDetailDetailFormScope>
}

function DetailBodyPrimaryRegion({
  primaryItemFields,
  idPrefix,
  selectedFieldId,
  namePrefix,
  spellPicker,
  detailFieldsDisabled,
}: Pick<
  MasterDetailDetailBodyProps,
  | 'primaryItemFields'
  | 'idPrefix'
  | 'selectedFieldId'
  | 'namePrefix'
  | 'spellPicker'
  | 'detailFieldsDisabled'
>) {
  const primaryFormItems = DetailBodyFormItemsContent({
    items: primaryItemFields,
    detailFieldsDisabled,
    idPrefix,
    selectedFieldId,
    namePrefix,
    region: 'primary',
  })
  if (!primaryFormItems) return null

  return (
    <MasterDetailDetailFormScope>
      <StructuredPrimaryFieldsHostPanel namePrefix={namePrefix} spellPicker={spellPicker}>
        {primaryFormItems}
      </StructuredPrimaryFieldsHostPanel>
    </MasterDetailDetailFormScope>
  )
}

function useMasterDetailFieldBindingConflict({
  leading,
  primary,
  namePrefix,
  inlineTitleField,
}: {
  leading: readonly FormItem[]
  primary: readonly FormItem[]
  namePrefix: string
  inlineTitleField?: MasterDetailInlineTitle['field']
}): FormItemBindingConflict | undefined {
  const values = useWatch()
  const bindings: (ReturnType<typeof collectActiveFormItemBindings>[number] & {
    region: string
  })[] = (
    [
      ['leading', leading],
      ['primary', primary],
    ] as const
  ).flatMap(([region, fields]) =>
    collectActiveFormItemBindings(fields, values, namePrefix).map((binding) => ({
      ...binding,
      region,
    })),
  )
  if (inlineTitleField) {
    bindings.unshift({
      path: `${namePrefix}.${inlineTitleField}`,
      region: 'inline title',
      kind: 'field',
    })
  }

  return findFormItemBindingConflict(bindings)
}

/**
 * Canonical structured-row detail body: one outer `FormRhythmStack` for leading fields,
 * facing preview, and primary fields. The shell owns spacing; domains supply slot content.
 */
export function MasterDetailDetailBody({
  leadingItemFields,
  primaryItemFields,
  facing,
  idPrefix,
  selectedFieldId,
  namePrefix,
  inlineTitleField,
  spellPicker,
  detailFieldsDisabled = false,
}: MasterDetailDetailBodyProps) {
  const hasLeading = Boolean(leadingItemFields?.length)
  const hasPrimary = primaryItemFields.length > 0
  const bindingConflict = useMasterDetailFieldBindingConflict({
    leading: leadingItemFields ?? [],
    primary: primaryItemFields,
    namePrefix,
    inlineTitleField,
  })

  const bindingDiagnostic = bindingConflict
    ? formatFormItemBindingConflictMessage(bindingConflict, 'master-detail')
    : undefined
  useEffect(() => {
    if (bindingDiagnostic) console.error(bindingDiagnostic)
  }, [bindingDiagnostic])

  if (!hasLeading && !facing && !hasPrimary) {
    return null
  }

  return (
    <FormRhythmStack>
      {bindingConflict ? (
        <Alert variant="destructive" role="alert">
          This section could not be loaded. Refresh and try again.
        </Alert>
      ) : null}
      {detailFieldsDisabled ? (
        <Text as="p" variant="supporting">
          {MASTER_DETAIL_ROW_EXCLUDED_EDIT_NOTICE}
        </Text>
      ) : null}
      {!bindingConflict && hasLeading ? (
        <DetailBodyFormItems
          items={leadingItemFields!}
          idPrefix={idPrefix}
          selectedFieldId={selectedFieldId}
          namePrefix={namePrefix}
          region="leading"
          detailFieldsDisabled={detailFieldsDisabled}
        />
      ) : null}
      {facing ? <StructuredFacingHostPanel facing={facing} /> : null}
      {!bindingConflict && hasPrimary ? (
        <DetailBodyPrimaryRegion
          primaryItemFields={primaryItemFields}
          idPrefix={idPrefix}
          selectedFieldId={selectedFieldId}
          namePrefix={namePrefix}
          spellPicker={spellPicker}
          detailFieldsDisabled={detailFieldsDisabled}
        />
      ) : null}
    </FormRhythmStack>
  )
}
