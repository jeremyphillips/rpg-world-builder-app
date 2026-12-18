import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

import type { ContentTypeKey } from '@rpg/contracts'

import { ContentFormOptionsGate } from '../forms/shells/layout/content-form-shell-layout'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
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

function ContentDetailCustomizationInner({
  campaignId,
  entity,
  def,
  summary,
  ctx,
  children,
}: {
  campaignId: string
  entity: ContentCustomizationEntityFields
  def: NonNullable<ReturnType<typeof resolveOverlayContentFormDef>>
  summary: NonNullable<ReturnType<typeof readContentCustomizationSummary>>
  ctx: ContentFormCtx
  children: ReactNode
}) {
  const canManage = useCanManageCampaign(campaignId)
  const showSurface = canManage && summary.state === 'modified'
  const [drawerOpen, setDrawerOpen] = useState(false)

  const openDrawer = useCallback(() => setDrawerOpen(true), [])

  const value = useMemo((): ContentDetailCustomizationContextValue => {
    if (!showSurface) {
      return { leadingActions: null }
    }
    return {
      leadingActions: <ViewChangesAction onClick={openDrawer} />,
    }
  }, [openDrawer, showSurface])

  return (
    <ContentDetailCustomizationContext.Provider value={value}>
      {children}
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
    </ContentDetailCustomizationContext.Provider>
  )
}

export function ContentDetailCustomizationProvider({
  contentTypeKey,
  campaignId,
  entity,
  children,
}: ContentDetailCustomizationProviderProps) {
  const def = resolveOverlayContentFormDef(contentTypeKey)
  const summary = readContentCustomizationSummary(entity)

  if (!def || !summary || summary.state !== 'modified') {
    return (
      <ContentDetailCustomizationContext.Provider value={{ leadingActions: null }}>
        {children}
      </ContentDetailCustomizationContext.Provider>
    )
  }

  return (
    <ContentFormOptionsGate campaignId={campaignId}>
      {(ctx) => (
        <ContentDetailCustomizationInner
          campaignId={campaignId}
          entity={entity}
          def={def}
          summary={summary}
          ctx={ctx}
        >
          {children}
        </ContentDetailCustomizationInner>
      )}
    </ContentFormOptionsGate>
  )
}
