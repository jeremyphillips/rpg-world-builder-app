import { useId } from 'react'
import { FormProvider, type UseFormReturn } from 'react-hook-form'
import { formatFieldMessage } from '@rpg/contracts'
import { TextField } from '@rpg/ui'

import {
  TABLE_BUILDER_NAME_HINT,
  TABLE_BUILDER_NAME_LABEL,
} from '../../lib/table-builder/table-builder-copy'
import type { TableBuilderFormValues } from '../../lib/table-builder/table-builder-draft'
import {
  isTableBuilderStructureConstrained,
  type TableBuilderHostConfig,
  type TableBuilderMode,
} from '../../lib/table-builder/table-builder-host-config'
import { FormSectionProvider } from '@rpg/ui/form'
import { TableBuilderHostConfigProvider } from '../../lib/table-builder/table-builder-host-context'
import {
  tableBuilderAuthoringPaneClasses,
  tableBuilderLayoutClasses,
  tableBuilderPreviewPaneClasses,
} from './table-builder.variants'
import { TableBuilderColumns } from './columns/table-builder-columns'
import { TableBuilderKindField } from './table-builder-kind-field'
import { TableBuilderPreview } from './preview/table-builder-preview'
import { TableBuilderValues } from './values/table-builder-values'

export type TableBuilderProps = {
  /** Isolated draft form owned by the hosting surface (modal or story harness). */
  form: UseFormReturn<TableBuilderFormValues>
  config: TableBuilderHostConfig
  mode: TableBuilderMode
  /** When false, the host wraps FormProvider and TableBuilderHostConfigProvider. */
  withProviders?: boolean
}

/**
 * Reusable structured-table authoring surface: name, columns editor, values
 * grid, and live preview. Renders no chrome of its own — the host provides the
 * modal (or page) shell, the `<form>` element, and footer actions.
 */
export function TableBuilder({ form, config, mode, withProviders = true }: TableBuilderProps) {
  const nameId = useId()
  const nameError = form.getFieldState('name', form.formState).error
  const allowedLevels = config.allowedLevels ?? []
  const hideStructureChrome = isTableBuilderStructureConstrained(config)

  const content = (
    <div className={tableBuilderLayoutClasses}>
      <div className={tableBuilderAuthoringPaneClasses}>
        {!hideStructureChrome ? (
          <>
            <TextField
              id={nameId}
              label={TABLE_BUILDER_NAME_LABEL}
              hint={TABLE_BUILDER_NAME_HINT}
              size="md"
              required
              error={nameError?.message ? formatFieldMessage(nameError.message) : undefined}
              invalid={Boolean(nameError)}
              {...form.register('name')}
            />
            <TableBuilderKindField config={config} mode={mode} />
            <TableBuilderColumns />
          </>
        ) : null}
        <TableBuilderValues allowedLevels={allowedLevels} />
      </div>
      <div className={tableBuilderPreviewPaneClasses}>
        <TableBuilderPreview />
      </div>
    </div>
  )

  if (!withProviders) return content

  return (
    <TableBuilderHostConfigProvider config={config}>
      <FormProvider {...form}>
        <FormSectionProvider density="compact">{content}</FormSectionProvider>
      </FormProvider>
    </TableBuilderHostConfigProvider>
  )
}
