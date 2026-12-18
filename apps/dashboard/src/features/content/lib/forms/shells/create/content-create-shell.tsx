import { useNavigate } from 'react-router-dom'
import type {
  ContentAccessTargetType,
  ContentCampaignAccessPatch,
  ContentTypeKey,
} from '@rpg/contracts'
import { emptyContentMediaSchema } from '@rpg/contracts'
import { Heading, Text } from '@rpg/ui'
import { useRef, useState, type ReactNode } from 'react'
import { isFormInstanceDiverged } from '@rpg/ui/form'
import type { FieldValues, UseFormReturn } from 'react-hook-form'

import { ContentFormPageShell } from '../layout/content-form-page-shell'
import {
  ArmorClassAuthoringNotice,
  ArmorClassAuthoringProvider,
} from '../session/armor-class-authoring-session'
import {
  armorClassAuthoringIsStale,
  armorClassRulesSignature,
  useArmorClassAuthoringSession,
} from '../session/armor-class-authoring-session.lib'
import {
  resolveContentFormLayout,
  type ContentFormLayout as ResolvedContentFormLayout,
} from '../layout/content-form-layout.lib'
import type { UnsavedChangesConfirmController } from '@/lib/form-unsaved-changes-guard'
import { notifyContentCreated } from '@/lib/notify'
import {
  formatContentCreateActionLabel,
  formatContentCreateErrorMessage,
  formatContentSaveDraftErrorMessage,
} from '../../../content-type-labels'
import { useContentWriteMutation } from '../../../list/use-content-mutations'
import { ContentAuthoringGate } from '../layout/content-authoring-gate'
import { ContentFormOptionsGate, ContentFormLayout } from '../layout/content-form-shell-layout'
import { type AnyContentFormDef, type ContentFormCtx } from '../../registry/content-form-registry'
import { resolveContentPostCreateEditHref } from '../layout/content-form-navigation'

import { prepareSerializedContentFormWrite } from '../submit/pipeline/prepare-serialized-content-form-write.lib'
import { resolveContentFormSchema } from '../edit/content-edit-load'
import { createWithDeferredCampaignAccess } from '../../../campaign-access/create-with-deferred-campaign-access'
import { CAMPAIGN_ACCESS_CREATE_DEFERRED_ERROR } from '../../../campaign-access/campaign-access-labels'
import {
  useContentFormSubmit,
  useContentFormSubmitProducerBinding,
} from '../submit/content-form-submit'
import { resolveContentFormNavigationFields } from '../host/content-form-host-projection'
import { resolveContentFormCreateDefaultValues } from '../../registry/content-form-registry'
import {
  probeFormSaveLifecycleCreatePersistSuccess,
  probeFormSaveLifecyclePersistSkipped,
} from '../../save-diagnostics/form-save-lifecycle-probe.lib'

export interface ContentCreateShellProps {
  def: AnyContentFormDef
  campaignId: string
  /** Page heading (e.g. `"New Species"`). */
  heading: string
  /** Href for the "Cancel" link (typically the overview). */
  backHref: string
  /** Merged on top of the form def's `createDefaultValues` (e.g. preset `kind`). */
  initialValues?: Record<string, unknown>
  /** Merged into the form layout context (e.g. family-scoped equipment kind). */
  formCtx?: Partial<ContentFormCtx>
  /** Applied to form values immediately before serialization on create submit. */
  prepareSubmitValues?: (values: Record<string, unknown>) => Record<string, unknown>
  /** Rendered inside the form header before campaign-access chrome (e.g. fixed-field registration). */
  formHeaderPrefix?: ReactNode
}

interface ContentCreateFormBodyProps {
  def: AnyContentFormDef
  contentTypeKey: ContentTypeKey
  campaignId: string
  backHref: string
  ctx: ContentFormCtx
  heading: string
  layout: ResolvedContentFormLayout
  initialValues?: Record<string, unknown>
  formCtx?: Partial<ContentFormCtx>
  prepareSubmitValues?: (values: Record<string, unknown>) => Record<string, unknown>
  formHeaderPrefix?: ReactNode
}

function ContentCreateFormBody({
  def,
  contentTypeKey,
  campaignId,
  backHref,
  ctx,
  heading,
  layout,
  initialValues,
  formCtx,
  prepareSubmitValues,
  formHeaderPrefix,
}: ContentCreateFormBodyProps) {
  const navigate = useNavigate()
  const mutation = useContentWriteMutation(def, campaignId)
  const [saveDraftPending, setSaveDraftPending] = useState(false)
  const [campaignAccessDeferredError, setCampaignAccessDeferredError] = useState<string | null>(
    null,
  )
  const campaignAccessDraftRef = useRef<ContentCampaignAccessPatch | null>(null)
  const leaveGuardRef = useRef<Pick<UnsavedChangesConfirmController, 'runTrusted'> | null>(null)
  const authoring = useArmorClassAuthoringSession(
    Boolean(def.armorClassRulesSensitive),
    ctx.armorClassRules,
  )
  const authoringCtx = def.armorClassRulesSensitive
    ? { ...ctx, armorClassRules: authoring.snapshot }
    : ctx
  const formKey = `content-create-${def.routeKey}-${campaignId}:${armorClassRulesSignature(authoring.snapshot)}:${authoring.generation}`

  const prepareCommitValues = prepareSubmitValues as
    | ((values: Record<string, unknown>) => Record<string, unknown>)
    | undefined

  const serializeInputCtx = {
    weaponCategoryBySlug: ctx.options?.weaponCategoryBySlug,
    campaignRules: ctx.campaignRules,
    equipmentKind: ctx.equipmentKind,
    armorClassRules: authoringCtx.armorClassRules,
  }

  const persistCreatedEntity = async (
    createBody: Record<string, unknown>,
    status: 'draft' | 'published',
    form?: UseFormReturn<FieldValues>,
  ) => {
    if (
      armorClassAuthoringIsStale({
        sensitive: authoring.sensitive,
        isDirty: form ? isFormInstanceDiverged(form) : false,
        snapshot: authoring.snapshot,
        live: authoring.live,
      })
    ) {
      probeFormSaveLifecyclePersistSkipped({ reason: 'write-gate' })
      return
    }

    const { entity: created, deferredAccessFailed } = await createWithDeferredCampaignAccess({
      campaignId,
      routeKey: def.routeKey,
      createInput: {
        ...createBody,
        status,
      },
      mutateAsync: (input) => mutation.mutateAsync(input) as Promise<{ id: string }>,
      pendingAccess: campaignAccessDraftRef.current,
      accessTargetType: contentTypeKey as ContentAccessTargetType,
    })

    if (deferredAccessFailed) {
      setCampaignAccessDeferredError(CAMPAIGN_ACCESS_CREATE_DEFERRED_ERROR)
    }

    const reconstructedDefaults =
      typeof def.toFormValues === 'function'
        ? def.toFormValues(created, { armorClassRules: authoringCtx.armorClassRules })
        : undefined
    probeFormSaveLifecycleCreatePersistSuccess({
      serverEntity: created,
      reconstructedDefaults,
      form,
      resolverFields: resolveContentFormNavigationFields(def, ctx),
      navigatesAway: true,
    })

    const editHref = resolveContentPostCreateEditHref(def, campaignId, created, formCtx)
    leaveGuardRef.current?.runTrusted(() => navigate(editHref))
    if (!deferredAccessFailed) {
      notifyContentCreated(contentTypeKey)
    }
  }

  const invalidPresentation = {
    resolverFields: resolveContentFormNavigationFields(def, ctx),
    formId: formKey,
  }

  const producerBinding = useContentFormSubmitProducerBinding()

  const {
    onSubmit: onPublish,
    formError: publishFormError,
    ProducerBoundary,
  } = useContentFormSubmit<Record<string, unknown>>({
    def,
    ctx,
    producerBinding,
    fallbackMessage: formatContentCreateErrorMessage(def.routeKey),
    prepareCommitValues,
    invalidPresentation,
    prepareWrite: (values, form) =>
      prepareSerializedContentFormWrite({
        def,
        values,
        form,
        inputCtx: serializeInputCtx,
        validationIntent: 'publish',
        operation: 'create',
        rulesetId: ctx.rulesetId,
        prepareFormValues: prepareSubmitValues,
      }),
    persist: async (wireInput, form) => {
      await persistCreatedEntity(wireInput as Record<string, unknown>, 'published', form)
    },
  })

  const { onSubmit: onSaveDraft, formError: saveDraftFormError } = useContentFormSubmit<
    Record<string, unknown>
  >({
    def,
    ctx,
    commitValidationIntent: 'draft',
    producerBinding,
    mountProducerChrome: false,
    fallbackMessage: formatContentSaveDraftErrorMessage(def.routeKey),
    prepareCommitValues,
    invalidPresentation,
    prepareWrite: (values, form) =>
      prepareSerializedContentFormWrite({
        def,
        values,
        form,
        inputCtx: serializeInputCtx,
        validationIntent: 'draft',
        operation: 'create',
        rulesetId: ctx.rulesetId,
        prepareFormValues: prepareSubmitValues,
      }),
    persist: async (wireInput, form) => {
      setSaveDraftPending(true)
      try {
        await persistCreatedEntity(wireInput as Record<string, unknown>, 'draft', form)
      } finally {
        setSaveDraftPending(false)
      }
    },
  })

  return (
    <ArmorClassAuthoringProvider value={authoring}>
      <>
        {campaignAccessDeferredError ? (
          <Text variant="warning" role="status" className="mb-4">
            {campaignAccessDeferredError}
          </Text>
        ) : null}
        <ContentFormLayout
          def={def}
          ctx={authoringCtx}
          schema={resolveContentFormSchema(def, authoringCtx, 'draft')}
          defaultValues={
            authoring.keptValues ?? {
              ...resolveContentFormCreateDefaultValues(def),
              ...initialValues,
              media: emptyContentMediaSchema,
            }
          }
          formKey={formKey}
          formMode="create"
          contentTypeKey={contentTypeKey}
          campaignId={campaignId}
          onCampaignAccessDraftChange={(patch) => {
            campaignAccessDraftRef.current = patch
          }}
          backHref={backHref}
          submitLabel={formatContentCreateActionLabel(contentTypeKey)}
          submitPending={mutation.isPending}
          formError={publishFormError ?? saveDraftFormError ?? null}
          onSubmit={onPublish}
          onSaveDraft={onSaveDraft}
          saveDraftPending={saveDraftPending}
          onLeaveGuardReady={(guard) => {
            leaveGuardRef.current = guard
          }}
          scrollMode={layout.scrollMode}
          previewEnabled={layout.previewEnabled}
          previewDraftBadge={layout.previewEnabled}
          producerBoundary={ProducerBoundary}
          formHeaderPrefix={
            <>
              {layout.previewEnabled ? (
                <Heading variant="page" as="h1">
                  {heading}
                </Heading>
              ) : null}
              {formHeaderPrefix}
              <ArmorClassAuthoringNotice />
            </>
          }
        />
      </>
    </ArmorClassAuthoringProvider>
  )
}

interface ContentCreateFormProps {
  def: AnyContentFormDef
  contentTypeKey: ContentTypeKey
  campaignId: string
  backHref: string
  heading: string
  layout: ResolvedContentFormLayout
  initialValues?: Record<string, unknown>
  formCtx?: Partial<ContentFormCtx>
  prepareSubmitValues?: (values: Record<string, unknown>) => Record<string, unknown>
  formHeaderPrefix?: ReactNode
}

function ContentCreateForm({
  def,
  contentTypeKey,
  campaignId,
  backHref,
  heading,
  layout,
  initialValues,
  formCtx,
  prepareSubmitValues,
  formHeaderPrefix,
}: ContentCreateFormProps) {
  return (
    <ContentFormOptionsGate campaignId={campaignId}>
      {(optionsCtx) => (
        <ContentCreateFormBody
          def={def}
          contentTypeKey={contentTypeKey}
          campaignId={campaignId}
          backHref={backHref}
          heading={heading}
          layout={layout}
          ctx={{
            ...optionsCtx,
            ...formCtx,
            campaignId,
            mode: 'create',
            entityCatalogLayer: 'homebrew',
            validationIntent: 'draft',
          }}
          initialValues={initialValues}
          formCtx={formCtx}
          prepareSubmitValues={prepareSubmitValues}
          formHeaderPrefix={formHeaderPrefix}
        />
      )}
    </ContentFormOptionsGate>
  )
}

/** Renders and submits the owning route's schema-driven create form. */
export function ContentCreateShell({
  def,
  campaignId,
  heading,
  backHref,
  initialValues,
  formCtx,
  prepareSubmitValues,
  formHeaderPrefix,
}: ContentCreateShellProps) {
  const layout = resolveContentFormLayout(def)
  const formContent = (
    <ContentAuthoringGate campaignId={campaignId}>
      <ContentCreateForm
        def={def}
        contentTypeKey={def.routeKey}
        campaignId={campaignId}
        backHref={backHref}
        heading={heading}
        layout={layout}
        initialValues={initialValues}
        formCtx={formCtx}
        prepareSubmitValues={prepareSubmitValues}
        formHeaderPrefix={formHeaderPrefix}
      />
    </ContentAuthoringGate>
  )

  return (
    <ContentFormPageShell scrollMode={layout.scrollMode} pageWidth={layout.pageWidth}>
      {layout.previewEnabled ? (
        formContent
      ) : (
        <>
          <Heading variant="page" as="h1">
            {heading}
          </Heading>
          {formContent}
        </>
      )}
    </ContentFormPageShell>
  )
}

export {
  ContentFormShellResolver,
  type ContentFormShellResolverProps,
} from '../layout/content-form-shell-resolver'
