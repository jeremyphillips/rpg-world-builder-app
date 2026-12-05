import { FormProvider, type UseFormReturn } from 'react-hook-form'

import type { TableBuilderFormValues } from '../../../lib/table-builder/table-builder-draft'
import type { TableBuilderHostConfig } from '../../../lib/table-builder/table-builder-host-config'
import { TableBuilderHostConfigProvider } from '../../../lib/table-builder/table-builder-host-context'
import { TableBuilderValues, type TableBuilderValuesChrome } from './table-builder-values'

export type TableBuilderValuesPaneProps = {
  form: UseFormReturn<TableBuilderFormValues>
  config: TableBuilderHostConfig
  allowedLevels: readonly number[]
  chrome?: TableBuilderValuesChrome
}

/**
 * Embeddable sparse values grid for hosts that own their own modal chrome.
 * Wraps the isolated table draft form and host config — no name/kind/preview panes.
 *
 * Validation, Zod resolver, unsaved-change guards, save/delete pipelines, and
 * extended-progression dock chrome are host-owned when composing ValuesPane (not
 * provided by this shell). Hosts must call their config's `validateDraftBeforeSave`
 * before persisting when draft rules apply.
 */
export function TableBuilderValuesPane({
  form,
  config,
  allowedLevels,
  chrome = 'bare',
}: TableBuilderValuesPaneProps) {
  return (
    <TableBuilderHostConfigProvider config={config}>
      <FormProvider {...form}>
        <TableBuilderValues allowedLevels={allowedLevels} chrome={chrome} />
      </FormProvider>
    </TableBuilderHostConfigProvider>
  )
}
