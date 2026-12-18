import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

import type { ContentTypeKey } from '@rpg/contracts'

import { ContentFormOptionsGate } from '../forms/shells/layout/content-form-shell-layout'
import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import { ViewChangesAction } from './components/view-changes-action'
import {
  readContentCustomizationSummary,
  readContentOverlayVersion,
  type ContentCustomizationEntityFields,
} from './content-customization-entity.lib'
import { ContentCustomizationDrawerHost } from './content-customization-drawer-host'
import { resolveOverlayContentFormDef } from './resolve-overlay-content-form-def.lib'
import { useContentCustomizationSurface } from './use-content-customization-surface'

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
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  const surface = useContentCustomizationSurface({
    def,
    campaignId,
    entity,
    summary,
    overlayVersion: readContentOverlayVersion(entity) ?? null,
    ctx,
    drawerOpen,
    onDrawerClose: closeDrawer,
  })

  const openDrawer = useCallback(() => {
    surface.prepareDrawerOpen()
    setDrawerOpen(true)
  }, [surface.prepareDrawerOpen])

  const value = useMemo((): ContentDetailCustomizationContextValue => {
    if (!surface.showSurface) {
      return { leadingActions: null }
    }
    return {
      leadingActions: <ViewChangesAction onClick={openDrawer} />,
    }
  }, [openDrawer, surface.showSurface])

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
