import type { ReactNode } from 'react'

import { DialogPanelScrollRegion } from '../../components/dialog/panel/dialog-panel-scroll-region.client'
import { FormItems } from '../containers/form-items.client'
import { FormRhythmStack } from '../context/form-section.context'
import { FormActionsBar, type FormActionsBarPlacement } from '../chrome/form-actions-bar'
import { FormStickyScrollBody } from '../chrome/form-sticky-scroll-body.client'
import { FormValueSyncEffects } from '../chrome/form-value-sync-effects.client'
import { Text } from '../../components/typography/text'
import type { FormItem, FormValueSync } from '../field-config'
import type { FormShellLayoutMode } from './form-shell-layout.lib'

export type FormShellFieldStackProps = {
  formId: string
  fields: FormItem[]
  /** Field or panel body when the shell does not render {@link FormItems}. */
  mainContent?: ReactNode
  /** Layout / vertical overrides on the scroll viewport when `externalFooter` — never horizontal inset. */
  contentClassName?: string
  scrollBodyClassName?: string
  layoutMode: FormShellLayoutMode
  header?: ReactNode
  contentWrapper?: (content: React.ReactNode) => React.ReactNode
  valueSyncs?: FormValueSync[]
}

type FormShellFieldStackScrollWrapOptions = Pick<
  FormShellFieldStackProps,
  'contentClassName' | 'scrollBodyClassName' | 'layoutMode'
>

function wrapFormShellFieldStackScroll(
  stack: ReactNode,
  { contentClassName, scrollBodyClassName, layoutMode }: FormShellFieldStackScrollWrapOptions,
): ReactNode {
  if (layoutMode === 'external') {
    return (
      <DialogPanelScrollRegion inset="section" viewportClassName={contentClassName}>
        {stack}
      </DialogPanelScrollRegion>
    )
  }

  if (layoutMode === 'docked') {
    return (
      <FormStickyScrollBody scrollBodyClassName={scrollBodyClassName} boundedScroll>
        {stack}
      </FormStickyScrollBody>
    )
  }

  if (layoutMode === 'document-sticky' || scrollBodyClassName) {
    return (
      <FormStickyScrollBody scrollBodyClassName={scrollBodyClassName} boundedScroll={false}>
        {stack}
      </FormStickyScrollBody>
    )
  }

  return stack
}

export function FormShellFieldStack({
  formId,
  fields,
  mainContent,
  contentClassName,
  scrollBodyClassName,
  layoutMode,
  header,
  contentWrapper,
  valueSyncs,
}: FormShellFieldStackProps) {
  const fieldContent = mainContent ?? <FormItems items={fields} idPrefix={formId} />
  const wrappedFieldContent = contentWrapper ? contentWrapper(fieldContent) : fieldContent

  const stack = mainContent ? (
    <FormRhythmStack className={layoutMode === 'external' ? undefined : contentClassName}>
      {header}
      {wrappedFieldContent}
    </FormRhythmStack>
  ) : (
    <>
      {header}
      <FormRhythmStack className={layoutMode === 'external' ? undefined : contentClassName}>
        {wrappedFieldContent}
        {valueSyncs && valueSyncs.length > 0 ? (
          <FormValueSyncEffects valueSyncs={valueSyncs} />
        ) : null}
      </FormRhythmStack>
    </>
  )

  return wrapFormShellFieldStackScroll(stack, {
    contentClassName,
    scrollBodyClassName,
    layoutMode,
  })
}

export type FormFooterRegionProps = {
  stickyFooter: boolean
  formError?: string | null
  validationSummary?: ReactNode
  footer: ReactNode
  actionsBarClassName?: string
  actionsBarPlacement?: FormActionsBarPlacement
}

export function FormFooterRegion({
  stickyFooter,
  formError,
  validationSummary,
  footer,
  actionsBarClassName,
  actionsBarPlacement = 'sticky',
}: FormFooterRegionProps) {
  if (stickyFooter) {
    return (
      <FormActionsBar
        className={actionsBarClassName}
        formError={formError}
        validationSummary={validationSummary}
        placement={actionsBarPlacement}
      >
        {footer}
      </FormActionsBar>
    )
  }

  if (!formError && !validationSummary && !footer) {
    return null
  }

  return (
    <>
      {formError ? (
        <Text variant="destructive" role="alert">
          {formError}
        </Text>
      ) : null}
      {validationSummary}
      {footer ? <div className="pt-4">{footer}</div> : null}
    </>
  )
}
