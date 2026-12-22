import type {
  CatalogLayer,
  ContentStatus,
  ContentTypeKey,
  OverlayReadDiagnostics,
  ResolvedContentCampaignAccess,
} from '@rpg/contracts'
import { emptyContentMediaSchema, type ContentMedia } from '@rpg/contracts'
import { Alert, Heading, Spinner, Text } from '@rpg/ui'
import { useQueryClient } from '@tanstack/react-query'
import { type ReactNode, useCallback, useMemo, useState } from 'react'
import { isFormInstanceDiverged } from '@rpg/ui/form'
import type { ContentCustomizationSummary } from '@rpg/contracts'
import type { DefaultValues, FieldValues, UseFormReturn } from 'react-hook-form'
import { useCanManageCampaign } from '@/features/campaign'
import { evaluateContentFormDocumentForWire } from '../../validation/content-form-wire-evaluate.lib'
import type { ZodType } from 'zod'

import { ContentFormPageShell } from '../layout/content-form-page-shell'
import { resolveContentFormLayout } from '../layout/content-form-layout.lib'
import { useSetBreadcrumbLabel } from '@/components/layout/breadcrumb/use-breadcrumb-label'
import { SubclassUnsavedEditsProvider } from '@/features/content/classes/hooks/subclass-unsaved-edits-context'
import { formatContentUpdateErrorMessage } from '../../../content-type-labels'
import { prepareSerializedContentFormWrite } from '../submit/pipeline/prepare-serialized-content-form-write.lib'
import { useContentFormSubmit } from '../submit/content-form-submit'
import { resolveContentFormNavigationFields } from '../host/content-form-host-projection'
import {
  persistContentEditUpdate,
  recomputeContentEditOverlayBaseline,
} from './content-edit-persist.lib'

import { resolveCatalogSeedBody } from '../../registry/resolve-catalog-seed-body.lib'
import { findContentOverlayListFailure } from '../../../list/create-content-list'
import { useContentWriteMutation } from '../../../list/use-content-mutations'
import { type AnyContentFormDef, type ContentFormCtx } from '../../registry/content-form-registry'
import { findContentEditEntity, loadContentEditFormState } from './content-edit-load'
import {
  ArmorClassAuthoringNotice,
  ArmorClassAuthoringProvider,
} from '../session/armor-class-authoring-session'
import {
  armorClassAuthoringBlocksBodyPersist,
  armorClassRulesSignature,
  useArmorClassAuthoringSession,
} from '../session/armor-class-authoring-session.lib'
import { useContentEditEntityFormState } from './content-edit-entity-form-state'
import { ContentFormOptionsGate, ContentFormLayout } from '../layout/content-form-shell-layout'
import { ContentAuthoringGate } from '../layout/content-authoring-gate'
import { ContentEditLifecycleActions } from './content-edit-lifecycle-actions'
import { ContentEditPublishProvider } from './content-edit-publish-context'
import { ContentEditHeadingBadges } from '../../../campaign-access/content-edit-heading-badges'
import {
  readContentCustomizationSummary,
  readContentOverlayVersion,
} from '../../../customization/content-customization-entity.lib'
import {
  ContentEditCustomizationDrawer,
  ContentEditCustomizationFormBridge,
  ContentEditCustomizationNotice,
} from '../../../customization/content-edit-customization-surface'
import { ContentEditEntityFormDialogs } from './content-edit-entity-form-dialogs'
import { draftPublishValidationSurface } from '../../validation/content-draft-publish-validation-surface.ref'

function ContentEditFormHeading({
  heading,
  contentTypeKey,
  source,
  status,
  campaignAccess,
  omitDraft = false,
  lifecycle,
  catalogLayerModified = false,
}: {
  heading: string
  contentTypeKey: ContentTypeKey
  source: CatalogLayer
  status: ContentStatus
  campaignAccess: ResolvedContentCampaignAccess
  omitDraft?: boolean
  catalogLayerModified?: boolean
  lifecycle: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Heading variant="page" as="h1">
          {heading}
        </Heading>
        <ContentEditHeadingBadges
          contentType={contentTypeKey}
          catalogLayer={source}
          status={status}
          campaignAccess={campaignAccess}
          omitDraft={omitDraft}
          modified={catalogLayerModified}
        />
      </div>
      {lifecycle}
    </div>
  )
}

export interface ContentEditShellProps {
  def: AnyContentFormDef
  campaignId: string
  entityId: string
  /** Loading state from the parent list query (used to resolve the entity). */
  isPending: boolean
  isError: boolean
  loadErrorLabel?: string
  notFoundLabel?: string
  /** Page heading factory — receives the entity name once resolved. */
  heading?: (name: string) => string
  /** Href for detail/breadcrumb links (not used for post-save navigation). */
  backHref: string
  /** Href for post-delete navigation (typically the type overview). */
  overviewHref: string
  /** Merged into the form layout context (e.g. family-scoped equipment kind). */
  formCtx?: Partial<ContentFormCtx>
}

interface ContentEditFormProps {
  def: AnyContentFormDef
  campaignId: string
  entityId: string
  notFoundLabel?: string
  heading?: (name: string) => string
  backHref: string
  overviewHref: string
  contentTypeKey: ContentTypeKey
  formCtx?: Partial<ContentFormCtx>
}

interface ContentEditFormReadyProps extends ContentEditFormProps {
  ctx: ContentFormCtx
}

interface ContentEditEntityFormProps<
  TEntity extends {
    id: string
    name: string
    catalogLayer: CatalogLayer
    status: ContentStatus
    campaignAccess?: ResolvedContentCampaignAccess
    media?: ContentMedia
  },
> {
  def: AnyContentFormDef
  entity: TEntity
  campaignId: string
  overviewHref: string
  contentTypeKey: ContentTypeKey
  headingFn: (name: string) => string
  layoutCtx: ContentFormCtx
  schema: ZodType<FieldValues>
  defaultValues: DefaultValues<FieldValues>
  submitPending: boolean
  formError: string | null
  onSubmit: (values: FieldValues, form: UseFormReturn<FieldValues>) => Promise<void>
  formKey?: string
  formHeaderNotice?: ReactNode
  formAccessory?: (form: UseFormReturn<FieldValues>) => ReactNode
  catalogLayerModified?: boolean
  customizationSummary?: ContentCustomizationSummary
  submitProducerBoundary?: React.ComponentType<{ children: React.ReactNode }>
}

function ContentEditEntityForm<
  TEntity extends {
    id: string
    name: string
    catalogLayer: CatalogLayer
    status: ContentStatus
    campaignAccess?: ResolvedContentCampaignAccess
    media?: ContentMedia
  },
>(props: ContentEditEntityFormProps<TEntity>) {
  return (
    <ContentEditPublishProvider>
      <ContentEditEntityFormBody {...props} />
    </ContentEditPublishProvider>
  )
}

function ContentEditEntityFormBody<
  TEntity extends {
    id: string
    name: string
    catalogLayer: CatalogLayer
    status: ContentStatus
    campaignAccess?: ResolvedContentCampaignAccess
    media?: ContentMedia
  },
>({
  entity,
  campaignId,
  overviewHref,
  contentTypeKey,
  headingFn,
  def,
  layoutCtx,
  schema,
  defaultValues,
  submitPending,
  formError,
  onSubmit,
  formKey,
  formHeaderNotice,
  formAccessory,
  catalogLayerModified = false,
  customizationSummary,
  submitProducerBoundary,
}: ContentEditEntityFormProps<TEntity>) {
  useSetBreadcrumbLabel(entity.name)
  const layout = resolveContentFormLayout(def)
  const {
    campaignAccess,
    setCampaignAccess,
    publishSchema,
    deleteFlow,
    publishFlow,
    demoteFlow,
    handlePublish,
    handleCoordinatedSaveSuccess,
    headerError,
    showLifecycleActions,
  } = useContentEditEntityFormState({
    entity,
    campaignId,
    overviewHref,
    contentTypeKey,
    def,
    layoutCtx,
    formError,
  })

  const heading = (
    <ContentEditFormHeading
      heading={headingFn(entity.name)}
      contentTypeKey={contentTypeKey}
      source={entity.catalogLayer}
      status={entity.status}
      campaignAccess={campaignAccess}
      omitDraft={layout.previewEnabled}
      catalogLayerModified={catalogLayerModified}
      lifecycle={
        showLifecycleActions ? (
          <ContentEditLifecycleActions
            publishFlow={publishFlow}
            demoteFlow={demoteFlow}
            deleteFlow={deleteFlow}
          />
        ) : null
      }
    />
  )

  const formLayout = (
    <ContentFormLayout
      def={def}
      ctx={layoutCtx}
      formKey={formKey ?? entity.id}
      schema={schema}
      defaultValues={{ ...defaultValues, media: entity.media ?? emptyContentMediaSchema }}
      formMode="edit"
      contentTypeKey={contentTypeKey}
      campaignId={campaignId}
      entityId={entity.id}
      campaignAccess={campaignAccess}
      onCampaignAccessPersisted={setCampaignAccess}
      submitLabel="Save changes"
      submitPending={submitPending}
      formError={headerError}
      onSubmit={onSubmit}
      onSaved={handleCoordinatedSaveSuccess}
      publishSchema={entity.status === 'draft' ? publishSchema : undefined}
      onPublish={entity.status === 'draft' ? handlePublish : undefined}
      scrollMode={layout.scrollMode}
      previewEnabled={layout.previewEnabled}
      previewDraftBadge={layout.previewEnabled && entity.status === 'draft'}
      customizationSummary={customizationSummary}
      producerBoundary={submitProducerBoundary}
      formAccessory={formAccessory}
      formHeaderPrefix={
        <>
          {heading}
          {formHeaderNotice}
        </>
      }
    />
  )

  const formBody = (
    <ContentAuthoringGate campaignId={campaignId}>
      <ContentFormPageShell scrollMode={layout.scrollMode} pageWidth={layout.pageWidth}>
        {formLayout}
      </ContentFormPageShell>

      <ContentEditEntityFormDialogs
        contentTypeKey={contentTypeKey}
        entityName={entity.name}
        deleteFlow={deleteFlow}
        demoteFlow={demoteFlow}
      />
    </ContentAuthoringGate>
  )

  return contentTypeKey === 'classes' ? (
    <SubclassUnsavedEditsProvider>{formBody}</SubclassUnsavedEditsProvider>
  ) : (
    formBody
  )
}

function ContentEditFormReady({
  def,
  campaignId,
  entityId,
  notFoundLabel = 'Item not found.',
  heading: headingFn = (name) => `Edit ${name}`,
  overviewHref,
  contentTypeKey,
  formCtx,
  ctx,
}: Omit<ContentEditFormReadyProps, 'backHref'>) {
  const listResult = def.useListQueryResult(campaignId)
  const entity = findContentEditEntity(listResult.data?.items, entityId)
  const overlayFailure = findContentOverlayListFailure(listResult.data?.overlayFailures, entityId)

  if (!entity) {
    if (overlayFailure) {
      return (
        <Alert variant="destructive" role="alert">
          {overlayFailure.message}
        </Alert>
      )
    }
    return (
      <Text variant="destructive" role="alert">
        {notFoundLabel}
      </Text>
    )
  }

  return (
    <ContentEditFormBody
      def={def}
      entity={entity}
      campaignId={campaignId}
      entityId={entityId}
      headingFn={headingFn}
      overviewHref={overviewHref}
      contentTypeKey={contentTypeKey}
      formCtx={formCtx}
      ctx={ctx}
    />
  )
}

interface ContentEditFormBodyProps {
  def: AnyContentFormDef
  entity: {
    id: string
    name: string
    catalogLayer: CatalogLayer
    status: ContentStatus
    campaignAccess?: ResolvedContentCampaignAccess
    media?: ContentMedia
  }
  campaignId: string
  entityId: string
  headingFn: (name: string) => string
  overviewHref: string
  contentTypeKey: ContentTypeKey
  formCtx?: Partial<ContentFormCtx>
  ctx: ContentFormCtx
}

function overlayReadDiagnosticsAlertMessage(
  diagnostics: OverlayReadDiagnostics | undefined,
): string | null {
  if (!diagnostics) return null
  const parts: string[] = []
  if (diagnostics.identityConflicts.length > 0) {
    parts.push('This record has overlay identity conflicts. Review before publishing changes.')
  }
  if (diagnostics.orphanedSeedOverrides.length > 0) {
    parts.push('Some stored seed overrides no longer match the current catalog seed.')
  }
  return parts.length > 0 ? parts.join(' ') : null
}

function useFrozenSystemOriginRowIds(entity: {
  id: string
  catalogLayer: CatalogLayer
  seedRowIdsByPath?: Readonly<Record<string, readonly string[]>>
}): ContentFormCtx['embeddedSystemOriginRowIds'] {
  const resolveSeedLocks = () => entity.seedRowIdsByPath

  const [systemOrigin, setSystemOrigin] = useState<{
    entityId: string
    ids: ContentFormCtx['embeddedSystemOriginRowIds']
  } | null>(() =>
    entity.catalogLayer === 'system' ? { entityId: entity.id, ids: resolveSeedLocks() } : null,
  )
  if (entity.catalogLayer === 'system' && systemOrigin?.entityId !== entity.id) {
    setSystemOrigin({
      entityId: entity.id,
      ids: resolveSeedLocks(),
    })
  } else if (entity.catalogLayer !== 'system' && systemOrigin) {
    setSystemOrigin(null)
  }
  return systemOrigin?.entityId === entity.id ? systemOrigin.ids : undefined
}

function ContentEditFormBody({
  def,
  entity,
  campaignId,
  entityId,
  headingFn,
  overviewHref,
  contentTypeKey,
  formCtx,
  ctx,
}: ContentEditFormBodyProps) {
  const queryClient = useQueryClient()
  const canManage = useCanManageCampaign(campaignId)
  const mutation = useContentWriteMutation(def, campaignId, entityId)
  const authoring = useArmorClassAuthoringSession(
    Boolean(def.armorClassRulesSensitive),
    ctx.armorClassRules,
  )

  const [resetFormEntity, setResetFormEntity] = useState<ContentEditFormBodyProps['entity'] | null>(
    null,
  )
  // Keep the reset response only until the list catches up or the editor changes.
  if (
    resetFormEntity &&
    (resetFormEntity.id !== entity.id ||
      readContentOverlayVersion(entity) === readContentOverlayVersion(resetFormEntity))
  ) {
    setResetFormEntity(null)
  }
  const entityForForm = resetFormEntity ?? entity

  const loaded = loadContentEditFormState({
    def,
    entity: entityForForm,
    optionsCtx: ctx,
    formCtx,
    campaignId,
    entityId,
    armorClassRules: authoring.snapshot,
  })
  const systemOriginRowIds = useFrozenSystemOriginRowIds(entityForForm)
  const layoutCtx = {
    ...loaded.layoutCtx,
    embeddedSystemOriginRowIds: systemOriginRowIds,
  }
  const catalogSeed = useMemo(
    () =>
      entityForForm.catalogLayer === 'system' && layoutCtx.rulesetId
        ? resolveCatalogSeedBody(def.routeKey, layoutCtx.rulesetId, entityId)
        : undefined,
    [def.routeKey, entityForForm.catalogLayer, entityId, layoutCtx.rulesetId],
  )
  const [overlayBaseline, setOverlayBaseline] = useState<Record<string, unknown> | null>(() => {
    if (entity.catalogLayer !== 'system' || !def.normalizeOverlayBody) return null
    const parsed = evaluateContentFormDocumentForWire(
      def,
      loaded.defaultValues as FieldValues,
      layoutCtx,
      loaded.validationIntent,
    )
    return def.normalizeOverlayBody(
      parsed as never,
      {
        entity,
        armorClassRules: layoutCtx.armorClassRules,
        equipmentKind: layoutCtx.equipmentKind,
      },
      loaded.validationIntent,
    )
  })
  const { schema, validationIntent, defaultValues } = loaded
  const [resetGeneration, setResetGeneration] = useState(0)
  const [changesDrawerOpen, setChangesDrawerOpen] = useState(false)
  const [customizationDirty, setCustomizationDirty] = useState<boolean | null>(null)
  const customizationSummary = readContentCustomizationSummary(entity)
  const overlayVersion = readContentOverlayVersion(entity) ?? null
  const catalogLayerModified =
    canManage && Boolean(def.overlayParticipantId) && customizationSummary?.state === 'modified'
  const formKey = `${entityForForm.id}:${armorClassRulesSignature(authoring.snapshot)}:${authoring.generation}:${readContentOverlayVersion(entityForForm) ?? 'none'}:${resetGeneration}`
  const handleCustomizationResetSuccess = useCallback(
    (resetEntity: { id: string; name: string } & Record<string, unknown>) => {
      const resetLoaded = loadContentEditFormState({
        def,
        entity: resetEntity as ContentEditFormBodyProps['entity'],
        optionsCtx: ctx,
        formCtx,
        campaignId,
        entityId,
        armorClassRules: authoring.snapshot,
      })
      setResetFormEntity(resetEntity as ContentEditFormBodyProps['entity'])
      setOverlayBaseline(
        recomputeContentEditOverlayBaseline({
          def,
          entity: resetEntity as ContentEditFormBodyProps['entity'],
          layoutCtx: resetLoaded.layoutCtx,
          validationIntent: resetLoaded.validationIntent,
          baseline: resetLoaded.defaultValues as FieldValues,
        }),
      )
      if (authoring.sensitive) {
        authoring.adoptLive(authoring.live)
      }
      setResetGeneration((value) => value + 1)
    },
    [authoring, campaignId, ctx, def, entityId, formCtx],
  )

  const serializeInputCtx = {
    entity,
    weaponCategoryBySlug: ctx.options?.weaponCategoryBySlug,
    campaignRules: layoutCtx.campaignRules,
    equipmentKind: layoutCtx.equipmentKind,
    armorClassRules: layoutCtx.armorClassRules,
  }

  const { onSubmit, formError, ProducerBoundary } = useContentFormSubmit<Record<string, unknown>>({
    def,
    ctx: layoutCtx,
    attemptScopeKey: `${campaignId}:${entityId}`,
    commitValidationIntent: validationIntent,
    fallbackMessage: formatContentUpdateErrorMessage(def.routeKey),
    invalidPresentation: {
      resolverFields: resolveContentFormNavigationFields(def, layoutCtx),
      formId: formKey,
    },
    prepareWrite: (values, form) =>
      prepareSerializedContentFormWrite({
        def,
        values,
        form,
        inputCtx: serializeInputCtx,
        validationIntent,
        operation: 'update',
        rulesetId: layoutCtx.rulesetId,
        serializeOptions: {
          overlayBaseline: overlayBaseline ?? undefined,
          catalogSeed,
          expectedOverlayVersion:
            (entity as { overlayVersion?: string | null }).overlayVersion ?? null,
          entityId,
          seedRowIdsByPath: (entity as { seedRowIdsByPath?: Record<string, readonly string[]> })
            .seedRowIdsByPath,
        },
      }),
    persist: async (wireInput, form, meta) => {
      const navigationFields = resolveContentFormNavigationFields(def, layoutCtx)
      const armorClassItems = navigationFields.filter(
        (item) => 'name' in item && item.name?.startsWith('armorClass'),
      )
      if (
        armorClassAuthoringBlocksBodyPersist({
          sensitive: authoring.sensitive,
          isDirty: isFormInstanceDiverged(form),
          snapshot: authoring.snapshot,
          live: authoring.live,
          saveWithoutDirty: authoring.saveWithoutDirty,
          form,
          armorClassItems,
        })
      ) {
        return
      }

      if (validationIntent === 'draft') {
        draftPublishValidationSurface.current?.(form.getValues())
      }

      const baseline = await persistContentEditUpdate({
        def,
        entity,
        campaignId,
        layoutCtx,
        wireInput: wireInput as Record<string, unknown>,
        form,
        mutation,
        queryClient,
        setOverlayBaseline,
        validationIntent,
        isAttemptCurrent: meta?.isAttemptCurrent,
      })
      if (validationIntent === 'draft') {
        draftPublishValidationSurface.current?.(baseline)
      }
    },
  })

  const formDefaults = authoring.keptValues ?? {
    ...defaultValues,
    media: entityForForm.media ?? emptyContentMediaSchema,
  }
  const overlayDiagnosticsMessage = overlayReadDiagnosticsAlertMessage(
    (entity as { overlayReadDiagnostics?: OverlayReadDiagnostics }).overlayReadDiagnostics,
  )

  const customizationChromeInput =
    def.overlayParticipantId && customizationSummary
      ? {
          def,
          campaignId,
          entity,
          summary: customizationSummary,
          overlayVersion,
          ctx: layoutCtx,
          drawerOpen: changesDrawerOpen,
          onDrawerOpenChange: setChangesDrawerOpen,
          onResetSuccess: handleCustomizationResetSuccess,
        }
      : null

  return (
    <ArmorClassAuthoringProvider value={authoring}>
      <ContentEditEntityForm
        def={def}
        entity={entity}
        campaignId={campaignId}
        overviewHref={overviewHref}
        contentTypeKey={contentTypeKey}
        headingFn={headingFn}
        layoutCtx={{
          ...layoutCtx,
          masterDetailVisibilityResetEpoch: resetGeneration,
        }}
        schema={schema}
        formKey={formKey}
        catalogLayerModified={catalogLayerModified}
        customizationSummary={customizationSummary}
        formHeaderNotice={
          <>
            <ArmorClassAuthoringNotice />
            {overlayDiagnosticsMessage ? (
              <Alert variant="warning" role="status">
                {overlayDiagnosticsMessage}
              </Alert>
            ) : null}
            {customizationChromeInput ? (
              <ContentEditCustomizationNotice
                campaignId={campaignId}
                summary={customizationChromeInput.summary}
                onReviewChanges={() => setChangesDrawerOpen(true)}
              />
            ) : null}
          </>
        }
        formAccessory={
          customizationChromeInput
            ? (form) => (
                <ContentEditCustomizationFormBridge
                  form={form}
                  onDirtyChange={setCustomizationDirty}
                />
              )
            : undefined
        }
        submitProducerBoundary={ProducerBoundary}
        defaultValues={formDefaults}
        submitPending={mutation.isPending}
        formError={formError ?? null}
        onSubmit={onSubmit}
      />
      {customizationChromeInput && customizationDirty !== null ? (
        <ContentEditCustomizationDrawer
          {...customizationChromeInput}
          hasUnsavedEdits={customizationDirty}
        />
      ) : null}
    </ArmorClassAuthoringProvider>
  )
}

function ContentEditForm(props: ContentEditFormProps) {
  return (
    <ContentFormOptionsGate campaignId={props.campaignId}>
      {(ctx) => <ContentEditFormReady {...props} ctx={ctx} />}
    </ContentFormOptionsGate>
  )
}

/**
 * Generic shell for editing an existing content item. Resolves the entity from
 * the cached list query via `ContentDetailResolver`-style logic, seeds the
 * `<Form>` with `toFormValues(entity)`, and submits via the update API.
 *
 * Rendered entirely within the normal AppShell so breadcrumbs etc. work. The
 * entity is read from the list cache (same as the detail view), avoiding an
 * extra network round-trip.
 */
export function ContentEditShell({
  def,
  campaignId,
  entityId,
  isPending,
  isError,
  loadErrorLabel = 'Could not load item.',
  notFoundLabel,
  heading,
  backHref,
  overviewHref,
  formCtx,
}: ContentEditShellProps) {
  const layout = resolveContentFormLayout(def)

  if (isPending) {
    return (
      <ContentFormPageShell scrollMode={layout.scrollMode} pageWidth={layout.pageWidth}>
        <div className="flex justify-center">
          <Spinner />
        </div>
      </ContentFormPageShell>
    )
  }

  if (isError) {
    return (
      <ContentFormPageShell scrollMode={layout.scrollMode} pageWidth={layout.pageWidth}>
        <Text variant="destructive" role="alert">
          {loadErrorLabel}
        </Text>
      </ContentFormPageShell>
    )
  }

  return (
    <ContentEditForm
      def={def}
      campaignId={campaignId}
      entityId={entityId}
      notFoundLabel={notFoundLabel}
      heading={heading}
      backHref={backHref}
      overviewHref={overviewHref}
      contentTypeKey={def.routeKey}
      formCtx={formCtx}
    />
  )
}
