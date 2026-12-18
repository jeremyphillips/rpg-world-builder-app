import type { ContentTypeKey } from '@rpg/contracts'
import { Spinner, Text } from '@rpg/ui'

import { ContentDetailCustomizationProvider } from '../../customization/content-detail-customization-context'
import type { ContentCustomizationEntityFields } from '../../customization/content-customization-entity.lib'
import { isContentTypeOverlayParticipant } from '../../customization/content-overlay-participant.lib'

type ContentDetailResolverProps<T extends { id: string; name: string }> = {
  isPending: boolean
  isError: boolean
  items: T[]
  itemId: string
  loadErrorLabel: string
  notFoundLabel: string
  contentTypeKey?: ContentTypeKey
  campaignId?: string
  children: (item: T) => React.ReactNode
}

/**
 * Handles the loading/error/not-found/ready pattern shared by every content
 * detail route shell. Pass a render prop for the ready state (typically
 * `*DetailContent`).
 */
export function ContentDetailResolver<T extends { id: string; name: string }>({
  isPending,
  isError,
  items,
  itemId,
  loadErrorLabel,
  notFoundLabel,
  contentTypeKey,
  campaignId,
  children,
}: ContentDetailResolverProps<T>) {
  if (isPending) {
    return <Spinner />
  }

  if (isError) {
    return (
      <Text variant="destructive" role="alert">
        {loadErrorLabel}
      </Text>
    )
  }

  const item = items.find((entry) => entry.id === itemId)

  if (!item) {
    return (
      <Text variant="destructive" role="alert">
        {notFoundLabel}
      </Text>
    )
  }

  const ready = children(item)

  if (contentTypeKey && campaignId && isContentTypeOverlayParticipant(contentTypeKey)) {
    return (
      <ContentDetailCustomizationProvider
        contentTypeKey={contentTypeKey}
        campaignId={campaignId}
        entity={item as T & ContentCustomizationEntityFields}
      >
        {ready}
      </ContentDetailCustomizationProvider>
    )
  }

  return ready
}
