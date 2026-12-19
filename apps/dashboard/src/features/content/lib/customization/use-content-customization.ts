import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from '@rpg/ui'

import type { AnyContentFormDef } from '../forms/registry/content-form-registry'
import { replaceCachedContentListEntity } from '../forms/shells/edit/content-edit-load'
import { invalidateContentFormDefQueries } from '../list/use-content-mutations'
import {
  deleteContentOverlay,
  getContentCustomization,
  getContentResetAvailability,
} from './customization-client'
import {
  formatCustomizationResetFailureToast,
  formatCustomizationResetSuccessToast,
} from './customization-labels'
import type { ContentOverlayResetMutationResult } from './customization.types'

export function contentCustomizationQueryKey(
  def: Pick<AnyContentFormDef, 'queryKey'>,
  campaignId: string,
  entityId: string,
): readonly unknown[] {
  return [...def.queryKey(campaignId), entityId, 'customization'] as const
}

export function useContentCustomization(
  def: Pick<AnyContentFormDef, 'routeKey' | 'queryKey'>,
  campaignId: string | undefined,
  entityId: string | undefined,
) {
  return useQuery({
    queryKey:
      campaignId && entityId
        ? contentCustomizationQueryKey(def, campaignId, entityId)
        : ['content', 'customization', 'disabled'],
    enabled: Boolean(campaignId && entityId),
    queryFn: () => getContentCustomization(campaignId!, def.routeKey, entityId!),
  })
}

export function useContentResetAvailability(
  def: Pick<AnyContentFormDef, 'routeKey'>,
  campaignId: string | undefined,
  entityId: string | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: [
      'content',
      def.routeKey,
      campaignId ?? '',
      entityId ?? '',
      'overlay',
      'reset-availability',
    ],
    enabled: Boolean(campaignId && entityId && (options?.enabled ?? true)),
    queryFn: () => getContentResetAvailability(campaignId!, def.routeKey, entityId!),
  })
}

export type ResetContentCustomizationInput<TEntity extends { id: string; name: string }> = {
  entity: TEntity
  overlayVersion: string | null
}

export function useResetContentCustomization<TEntity extends { id: string; name: string }>(
  def: Pick<AnyContentFormDef, 'routeKey' | 'queryKey' | 'invalidateQueryKeys'>,
  campaignId: string,
  entityId: string,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (
      input: ResetContentCustomizationInput<TEntity>,
    ): Promise<ContentOverlayResetMutationResult<TEntity>> => {
      const result = await deleteContentOverlay<TEntity>(
        campaignId,
        def.routeKey,
        entityId,
        input.overlayVersion,
      )
      if (!result.ok) {
        return { status: 'reset_blocked', blockers: result.blockers }
      }
      return {
        status: 'success',
        entity: result.entity,
        postResetReferences: result.postResetReferences,
        postResetReferenceScanFailed: result.postResetReferenceScanFailed,
        postResetWriteProjectionFailed: result.postResetWriteProjectionFailed,
      }
    },
    onSuccess: (result, variables) => {
      if (result.status === 'reset_blocked') return

      queryClient.setQueryData(def.queryKey(campaignId), (current: unknown) =>
        replaceCachedContentListEntity(current, result.entity),
      )

      void queryClient.invalidateQueries({
        queryKey: contentCustomizationQueryKey(def, campaignId, entityId),
      })
      invalidateContentFormDefQueries(queryClient, campaignId, def)

      toast.success(formatCustomizationResetSuccessToast(variables.entity.name))
    },
    onError: (_error, variables) => {
      toast.error(formatCustomizationResetFailureToast(variables.entity.name))
    },
  })
}
