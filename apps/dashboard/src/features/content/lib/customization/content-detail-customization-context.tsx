import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

import type { ContentTypeKey } from '@rpg/contracts'

import { ContentFormOptionsGate } from '../forms/shells/layout/content-form-shell-layout'
import { useCanManageCampaign } from '@/features/campaign'

import { ViewChangesAction } from './components/view-changes-action'
import {
  readContentCustomizationSummary,
  readContentOverlayVersion,
  type ContentCustomizationEntityFields,
} from './content-customization-entity.lib'
import { ContentCustomizationDrawerHost } from './content-customization-drawer-host'
import { resolveOverlayContentFormDef } from './resolve-overlay-content-form-def.lib'

type ContentDetailCustomizationContextValue = {
  leadingActions: ReactNode
}

const ContentDetailCustomizationContext = createContext<ContentDetailCustomizationContextValue>({
  leadingActions: null,
})

export function useContentDetailCustomizationActions(): ReactNode {
  return useContext(ContentDetailCustomizationContext).leadingActions
}

type ContentDetailCustomizationProviderProps = {
  contentTypeKey: ContentTypeKey
  campaignId: string
  entity: ContentCustomizationEntityFields
  children: ReactNode
}

export function ContentDetailCustomizationProvider({
  contentTypeKey,
  campaignId,
  entity,
  children,
}: ContentDetailCustomizationProviderProps) {
  const def = resolveOverlayContentFormDef(contentTypeKey)
  const summary = readContentCustomizationSummary(entity)
  const canManage = useCanManageCampaign(campaignId)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const openDrawer = useCallback(() => setDrawerOpen(true), [])

  const showViewChanges = Boolean(canManage && def && summary && summary.state === 'modified')
  const showDrawerHost = Boolean(
    canManage && def && summary && (summary.state === 'modified' || drawerOpen),
  )

  const value = useMemo((): ContentDetailCustomizationContextValue => {
    if (!showViewChanges) {
      return { leadingActions: null }
    }
    return {
      leadingActions: <ViewChangesAction onClick={openDrawer} />,
    }
  }, [openDrawer, showViewChanges])

  if (!def || !summary) {
    return (
      <ContentDetailCustomizationContext.Provider value={{ leadingActions: null }}>
        {children}
      </ContentDetailCustomizationContext.Provider>
    )
  }

  return (
    <ContentDetailCustomizationContext.Provider value={value}>
      {children}
      {showDrawerHost ? (
        <ContentFormOptionsGate campaignId={campaignId}>
          {(ctx) => (
            <ContentCustomizationDrawerHost
              def={def}
              campaignId={campaignId}
              entity={entity}
              summary={summary}
              overlayVersion={readContentOverlayVersion(entity) ?? null}
              ctx={ctx}
              open={drawerOpen}
              onOpenChange={setDrawerOpen}
            />
          )}
        </ContentFormOptionsGate>
      ) : null}
    </ContentDetailCustomizationContext.Provider>
  )
}
