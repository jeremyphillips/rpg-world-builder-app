import type { FieldValues, UseFormReturn } from 'react-hook-form'
import type {
  ContentCampaignAccessPatch,
  CatalogLayer,
  ContentTypeKey,
  ResolvedContentCampaignAccess,
  SystemRulesetId,
} from '@rpg/contracts'
import type { ContentMediaDomain } from '@rpg/contracts'
import { useMemo } from 'react'
import { useWatch } from 'react-hook-form'
import { FormItems, FormRhythmStack, useFormSectionContext, type FormItem } from '@rpg/ui/form'

import type {
  FormLeaveGuardInFormNavigation,
  UnsavedChangesConfirmController,
} from '@/lib/form-unsaved-changes-guard'
import type { CampaignAvailabilityPresentation } from '@/lib/campaign-availability/campaign-availability-form-fields'
import { ManagedMediaField, resolveContentMediaFieldConfig } from '@/features/media'

import { useCampaignAccessForm } from '../../../campaign-access/campaign-access-form-state'
import { buildContentAvailabilitySlotItem } from '../../fields/content-availability-slot.lib'
import {
  useContentSaveSession,
  type CoordinatedSaveSavedEvent,
} from '../session/use-content-save-session'
import { ContentFormFooter } from './content-form-footer'
import type { AnyContentFormDef, ContentFormCtx } from '../../registry/content-form-registry'
import {
  buildContentIdentityFields,
  type ContentIdentityLayout,
} from '../../fields/content-identity-form-fields'
import { buildContentMediaIdentityContext } from './content-form-media-identity.lib'

export interface ContentFormCampaignAccessProps {
  def: AnyContentFormDef
  ctx: ContentFormCtx
  formKey?: string
  campaignId?: string
  entityId?: string
  campaignAccess?: ResolvedContentCampaignAccess
  onCampaignAccessDraftChange?: (patch: ContentCampaignAccessPatch) => void
  onCampaignAccessPersisted?: (access: ResolvedContentCampaignAccess) => void
  identityLayout?: ContentIdentityLayout
  availabilityPresentation?: CampaignAvailabilityPresentation
  form?: UseFormReturn<FieldValues>
  mediaDomain?: ContentMediaDomain
  entityCatalogLayer?: CatalogLayer
  formMode?: 'create' | 'edit'
}

function ContentMediaIdentitySlot({
  domain,
  form,
  campaignId,
  contentType,
  catalogLayer,
  entitySlug,
  entityRulesetId,
  campaignRulesetId,
  formMode,
}: {
  domain: ContentMediaDomain
  form: UseFormReturn<FieldValues>
  campaignId?: string
  contentType: ContentTypeKey
  catalogLayer?: CatalogLayer
  entitySlug?: string
  entityRulesetId?: SystemRulesetId
  campaignRulesetId?: SystemRulesetId
  formMode?: 'create' | 'edit'
}) {
  const watchedSlug = useWatch({ control: form.control, name: 'slug' }) as string | undefined
  const slug = entitySlug ?? watchedSlug
  const contentContext = useMemo(
    () =>
      buildContentMediaIdentityContext({
        domain,
        catalogLayer,
        contentType,
        slug,
        entityRulesetId,
        campaignRulesetId,
      }),
    [campaignRulesetId, catalogLayer, contentType, domain, entityRulesetId, slug],
  )
  return (
    <ManagedMediaField
      config={{ domain, presentation: { layout: 'compact' } }}
      scope={{ kind: 'campaign-content', campaignId: campaignId ?? 'draft' }}
      formMode={formMode}
      contentContext={contentContext}
    />
  )
}

export function ContentFormHeader({
  def,
  ctx,
  formKey,
  campaignId,
  entityId,
  campaignAccess,
  onCampaignAccessDraftChange,
  onCampaignAccessPersisted,
  identityLayout = 'stacked',
  availabilityPresentation = 'disclosure',
  form,
  mediaDomain,
  entityCatalogLayer,
  formMode,
}: ContentFormCampaignAccessProps) {
  const { density } = useFormSectionContext()
  const idPrefix = formKey ?? 'content-form'
  const nameItem = def.nameField(ctx)
  const availabilityItem: FormItem | undefined = campaignId
    ? buildContentAvailabilitySlotItem({
        campaignId,
        targetType: def.routeKey as ContentTypeKey,
        entityId,
        density,
        presentation: availabilityPresentation,
        initialAccess: campaignAccess,
        onDraftChange: onCampaignAccessDraftChange,
        onPersistedChange: onCampaignAccessPersisted,
      })
    : undefined

  const mediaConfig = mediaDomain
    ? { domain: mediaDomain, presentation: { layout: 'compact' as const } }
    : resolveContentMediaFieldConfig(def.routeKey)
  const items = availabilityItem
    ? buildContentIdentityFields({
        layout: identityLayout,
        nameItem,
        availabilityItem,
      })
    : [nameItem]

  return (
    <FormRhythmStack>
      <div className="flex items-start justify-between gap-4">
        {form && mediaConfig ? (
          <ContentMediaIdentitySlot
            domain={mediaConfig.domain}
            form={form}
            campaignId={campaignId}
            contentType={def.routeKey as ContentTypeKey}
            catalogLayer={entityCatalogLayer}
            entitySlug={ctx.entitySlug}
            entityRulesetId={ctx.entityRulesetId}
            campaignRulesetId={ctx.rulesetId}
            formMode={formMode}
          />
        ) : null}
        <div className="min-w-0 flex-1">
          <FormRhythmStack>
            <FormItems items={items} idPrefix={idPrefix} />
          </FormRhythmStack>
        </div>
      </div>
    </FormRhythmStack>
  )
}

export interface ContentFormFooterShellProps<TFormValues extends FieldValues = FieldValues> {
  formMode: 'create' | 'edit'
  backHref?: string
  submitLabel: string
  submitPending: boolean
  onSaveDraft?: (values: TFormValues, form: UseFormReturn<TFormValues>) => void | Promise<void>
  saveDraftPending?: boolean
  onSubmit: (values: TFormValues, form: UseFormReturn<TFormValues>) => Promise<void>
  onSaved?: (event: CoordinatedSaveSavedEvent) => void
  onLeaveGuardReady?: (guard: Pick<UnsavedChangesConfirmController, 'runTrusted'>) => void
  inFormNavigation?: FormLeaveGuardInFormNavigation
}

export function ContentFormSaveFooter<TFormValues extends FieldValues>({
  form,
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
}: ContentFormFooterShellProps<TFormValues> & { form: UseFormReturn<TFormValues> }) {
  const campaignAccess = useCampaignAccessForm()
  const actionState = useContentSaveSession({
    mode: formMode,
    pending: submitPending,
    form,
    onSubmit,
    onSaved,
  })
  const extraUnsavedEdits =
    formMode === 'create' ? actionState.hasUnsavedEdits : campaignAccess.isDirty

  return (
    <ContentFormFooter
      mode={formMode}
      form={form}
      backHref={backHref}
      submitLabel={submitLabel}
      pending={submitPending || form.formState.isSubmitting}
      leaveGuardPending={formMode === 'create' ? submitPending || saveDraftPending : submitPending}
      onSaveDraft={onSaveDraft}
      saveDraftPending={saveDraftPending}
      actionState={formMode === 'edit' ? actionState : undefined}
      extraUnsavedEdits={extraUnsavedEdits}
      onLeaveGuardReady={onLeaveGuardReady}
      inFormNavigation={inFormNavigation}
    />
  )
}
