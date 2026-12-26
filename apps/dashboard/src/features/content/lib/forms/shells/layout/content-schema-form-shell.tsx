import * as React from 'react'
import { useSearchParams } from 'react-router-dom'
import type { DefaultValues, FieldValues, UseFormReturn } from 'react-hook-form'
import type { ZodType } from 'zod'
import {
  Form,
  TabbedForm,
  collectTabbedFormResolverItems,
  type FormIssue,
  type FormItem,
  type FormValueSync,
  type TabbedFormTab,
} from '@rpg/ui/form'

import { CampaignAccessFormProvider } from '../../../campaign-access/campaign-access-form-context'
import { ContentFormWriteGateProvider } from './content-form-write-gate'
import { ContentEditPublishBridge } from '../edit/content-edit-publish-bridge'
import type { ContentCustomizationSummary } from '@rpg/contracts'
import type { ContentFormCampaignAccessProps } from './content-form-shell-layout.lib'
import {
  ContentFormHeader,
  ContentFormSaveFooter,
  type ContentFormFooterShellProps,
} from './content-form-shell-layout.lib'
import type { ContentFormScrollMode } from './content-form-layout.lib'
import { contentViewportFormFillClasses } from './content-form-page-shell.variants'
import {
  ContentPreviewCompactTrigger,
  ContentPreviewRail,
} from '../../preview/content-preview-rail'
import { ContentPreviewUiProvider } from '../../preview/content-preview-ui-context'
import { resolveContentPublishSchema } from '../edit/content-edit-load'
import {
  CONTENT_FORM_TAB_SEARCH_PARAM,
  applyContentFormTabSearchParam,
  resolveContentFormActiveTabId,
  resolveContentFormTabFromSearch,
} from './content-form-tab-search.lib'
import { ContentFormPublishValidationBridge } from '../../validation/content-form-publish-validation.client'
import { ContentCreatePublishValidationBridge } from './content-create-publish-validation-bridge.client'
import { ContentDraftPublishValidationSurfaceBridge } from '../../validation/content-draft-publish-validation-surface.client'
import { augmentTabsWithHoistedName } from './content-schema-form-tabs.lib'

interface ContentSchemaFormShellProps<
  TFormValues extends FieldValues,
> extends ContentFormFooterShellProps<TFormValues> {
  schema: ZodType<TFormValues>
  defaultValues?: DefaultValues<TFormValues>
  formKey?: string
  formError: string | null
  onSubmit: (values: TFormValues, form: UseFormReturn<TFormValues>) => Promise<void>
  valueSyncs?: FormValueSync[]
  beforeSubmit?: (
    values: TFormValues,
    form: UseFormReturn<TFormValues>,
  ) => boolean | Promise<boolean>
  submitConfirmDialog?: React.ReactNode
  publishSchema?: ZodType<TFormValues>
  onPublish?: () => Promise<void>
  headerProps: ContentFormCampaignAccessProps
  headerPrefix?: React.ReactNode
  formAccessory?: (form: UseFormReturn<TFormValues>) => React.ReactNode
  fields?: FormItem[]
  tabs?: TabbedFormTab[]
  producerBoundary?: React.ComponentType<{ children: React.ReactNode }>
  previewDraftBadge?: boolean
  scrollMode: ContentFormScrollMode
  previewEnabled: boolean
  customizationSummary?: ContentCustomizationSummary
}

function useContentSchemaSubmitHandler<TFormValues extends FieldValues>(
  onSubmit: (values: TFormValues, form: UseFormReturn<TFormValues>) => Promise<void>,
  beforeSubmit?: (
    values: TFormValues,
    form: UseFormReturn<TFormValues>,
  ) => boolean | Promise<boolean>,
) {
  return React.useCallback(
    async (values: TFormValues, form: UseFormReturn<TFormValues>) => {
      if (beforeSubmit) {
        const proceed = await beforeSubmit(values, form)
        if (!proceed) return
      }
      await onSubmit(values, form)
    },
    [beforeSubmit, onSubmit],
  )
}

function ContentSchemaFormFooter<TFormValues extends FieldValues>({
  form,
  publishSchema,
  onPublish,
  formKey,
  publishFields,
  footerShellProps,
  onPublishValidationFailed,
}: {
  form: UseFormReturn<TFormValues>
  publishSchema?: ZodType<TFormValues>
  onPublish?: () => Promise<void>
  formKey?: string
  publishFields: FormItem[]
  footerShellProps: ContentFormFooterShellProps<TFormValues>
  onPublishValidationFailed: () => void
}) {
  return (
    <>
      {publishSchema && onPublish && formKey ? (
        <ContentEditPublishBridge
          publishSchema={publishSchema}
          fields={publishFields}
          formId={formKey}
          onPublish={onPublish}
          onPublishValidationFailed={onPublishValidationFailed}
        />
      ) : null}
      <ContentFormSaveFooter form={form} {...footerShellProps} />
    </>
  )
}

export function ContentSchemaFormShell<TFormValues extends FieldValues>(
  props: ContentSchemaFormShellProps<TFormValues>,
) {
  return (
    <CampaignAccessFormProvider>
      <ContentSchemaFormShellBody<TFormValues> key={props.formKey} {...props} />
    </CampaignAccessFormProvider>
  )
}

function ContentSchemaFormShellBody<TFormValues extends FieldValues>({
  schema,
  defaultValues,
  formKey,
  formError,
  onSubmit,
  valueSyncs,
  beforeSubmit,
  submitConfirmDialog,
  publishSchema,
  onPublish,
  headerProps,
  headerPrefix,
  formAccessory,
  fields,
  tabs,
  producerBoundary,
  formMode,
  backHref,
  submitLabel,
  submitPending,
  onSaveDraft,
  saveDraftPending,
  onSaved,
  onLeaveGuardReady,
  previewDraftBadge = false,
  scrollMode,
  previewEnabled,
  customizationSummary,
}: ContentSchemaFormShellProps<TFormValues>) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [hasAttemptedPublish, setHasAttemptedPublish] = React.useState(false)
  const [publishPresentationIssues, setPublishPresentationIssues] = React.useState<FormIssue[]>([])
  const markPublishAttempted = React.useCallback(() => {
    setHasAttemptedPublish(true)
  }, [])
  const resetValidationPresentation = React.useCallback(() => {
    setHasAttemptedPublish(false)
    setPublishPresentationIssues([])
  }, [])
  const handlePublishIssuesChange = React.useCallback(
    ({ issues }: { issues: readonly FormIssue[] }) => {
      setPublishPresentationIssues([...issues])
    },
    [],
  )

  const handleSubmit = useContentSchemaSubmitHandler(onSubmit, beforeSubmit)
  const resolvedPublishSchema = React.useMemo(
    () => publishSchema ?? resolveContentPublishSchema(headerProps.def, headerProps.ctx),
    [headerProps.ctx, headerProps.def, publishSchema],
  )
  const tabbedFormTabs = React.useMemo(
    () =>
      tabs
        ? augmentTabsWithHoistedName(tabs, headerProps.def.nameField(headerProps.ctx))
        : undefined,
    [headerProps.ctx, headerProps.def, tabs],
  )
  const inFormNavigation = tabbedFormTabs
    ? {
        inFormSearchParams: [CONTENT_FORM_TAB_SEARCH_PARAM] as const,
      }
    : undefined
  const footerShellProps: ContentFormFooterShellProps<TFormValues> = {
    formMode,
    backHref,
    submitLabel,
    submitPending,
    onSaveDraft,
    saveDraftPending,
    onSubmit,
    onSaved,
    onLeaveGuardReady,
    inFormNavigation,
  }
  const defaultActiveTabId = React.useMemo(() => {
    if (!tabbedFormTabs?.length) return undefined
    return resolveContentFormTabFromSearch(
      tabbedFormTabs,
      searchParams.get(CONTENT_FORM_TAB_SEARCH_PARAM),
    )
    // TabbedForm keeps `defaultActiveTabId` stable for the entity; URL tab changes use `activeTabId` only.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- freeze default from first render per formKey
  }, [formKey, tabbedFormTabs])
  const activeTabId = React.useMemo(
    () =>
      resolveContentFormActiveTabId(
        tabbedFormTabs,
        searchParams.get(CONTENT_FORM_TAB_SEARCH_PARAM),
      ),
    [searchParams, tabbedFormTabs],
  )
  const handleActiveTabChange = React.useCallback(
    (nextTabId: string) => {
      if (!tabbedFormTabs?.length) return
      const defaultTabId = tabbedFormTabs[0]!.id
      setSearchParams(
        (current) => {
          const next = applyContentFormTabSearchParam(current, nextTabId, defaultTabId)
          return next.toString() === current.toString() ? current : next
        },
        { replace: false },
      )
    },
    [setSearchParams, tabbedFormTabs],
  )
  const publishFields = React.useMemo(
    () => (tabbedFormTabs ? collectTabbedFormResolverItems(tabbedFormTabs) : (fields ?? [])),
    [fields, tabbedFormTabs],
  )
  const isViewport = scrollMode === 'viewport'
  const header = (form: UseFormReturn<TFormValues>) => (
    <>
      {headerPrefix}
      <ContentFormHeader
        {...headerProps}
        formKey={formKey}
        form={form as UseFormReturn<FieldValues>}
      />
      {formMode === 'edit' &&
      (headerProps.ctx.validationIntent === 'draft' ||
        headerProps.ctx.validationIntent === 'publish') ? (
        <ContentDraftPublishValidationSurfaceBridge
          def={headerProps.def}
          ctx={headerProps.ctx}
          validationIntent={headerProps.ctx.validationIntent}
          publishFields={publishFields}
          formId={formKey ?? 'content-form'}
          onPublishIssuesChange={handlePublishIssuesChange}
        />
      ) : null}
      {previewEnabled ? (
        <>
          <ContentFormPublishValidationBridge
            schema={resolvedPublishSchema}
            tabs={tabbedFormTabs!}
            onValidationChange={handlePublishIssuesChange}
          />
          {formMode === 'create' ? (
            <ContentCreatePublishValidationBridge
              publishSchema={resolvedPublishSchema}
              publishFields={publishFields}
              onPublishAttempted={markPublishAttempted}
              onPublishIssuesChange={handlePublishIssuesChange}
            />
          ) : null}
        </>
      ) : null}
      {formAccessory?.(form)}
    </>
  )
  const footer = (form: UseFormReturn<TFormValues>) => (
    <ContentSchemaFormFooter
      form={form}
      publishSchema={publishSchema}
      onPublish={onPublish}
      formKey={formKey}
      publishFields={publishFields}
      footerShellProps={footerShellProps}
      onPublishValidationFailed={markPublishAttempted}
    />
  )

  return (
    <ContentFormWriteGateProvider>
      {tabbedFormTabs ? (
        <ContentPreviewUiProvider>
          <div className={isViewport ? contentViewportFormFillClasses : undefined}>
            <TabbedForm<TFormValues>
              key={formKey}
              id={formKey}
              uiStateKey={formKey}
              schema={schema}
              tabs={tabbedFormTabs}
              defaultActiveTabId={defaultActiveTabId}
              activeTabId={activeTabId}
              onActiveTabChange={handleActiveTabChange}
              defaultValues={defaultValues}
              valueSyncs={valueSyncs}
              onSubmit={handleSubmit}
              formError={formError}
              header={header}
              footer={footer}
              documentScroll={!isViewport}
              className={isViewport ? contentViewportFormFillClasses : undefined}
              scrollBodyClassName={isViewport ? 'pt-8' : undefined}
              hasAttemptedPublish={hasAttemptedPublish}
              onMarkPublishAttempted={markPublishAttempted}
              publishPresentationIssues={publishPresentationIssues}
              publishPresentationEnabled={previewEnabled}
              onResetValidationPresentation={resetValidationPresentation}
              producerBoundary={producerBoundary}
              aside={
                previewEnabled ? (
                  <ContentPreviewRail
                    def={headerProps.def}
                    ctx={headerProps.ctx}
                    tabs={tabbedFormTabs}
                    showDraftBadge={previewDraftBadge}
                    campaignId={headerProps.campaignId}
                    entityId={headerProps.entityId}
                    customizationSummary={customizationSummary}
                  />
                ) : undefined
              }
              tabRowTrailing={previewEnabled ? <ContentPreviewCompactTrigger /> : undefined}
            />
          </div>
        </ContentPreviewUiProvider>
      ) : (
        <div className={isViewport ? contentViewportFormFillClasses : undefined}>
          <Form<TFormValues>
            key={formKey}
            id={formKey}
            uiStateKey={formKey}
            schema={schema}
            fields={fields ?? []}
            defaultValues={defaultValues}
            onSubmit={handleSubmit}
            formError={formError}
            valueSyncs={valueSyncs}
            stickyFooter
            documentScroll={!isViewport}
            className={isViewport ? contentViewportFormFillClasses : undefined}
            scrollBodyClassName={isViewport ? 'pt-8' : undefined}
            header={header}
            footer={footer}
            producerBoundary={producerBoundary}
          />
        </div>
      )}
      {submitConfirmDialog}
    </ContentFormWriteGateProvider>
  )
}
