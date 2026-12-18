import { useContext, type ReactElement, type ReactNode } from 'react'
import { emptyOverlayChangeCounts } from '@rpg/contracts'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { PageChromeActionsContext } from '@/components/layout/page-chrome/page-chrome-actions-context'
import { PageChromeActionsProvider } from '@/components/layout/page-chrome/page-chrome-actions-provider'

vi.mock('@/features/campaign', () => ({
  useCanManageCampaign: vi.fn(() => true),
}))

vi.mock('../../forms/shells/layout/content-form-shell-layout', () => ({
  ContentFormOptionsGate: ({ children }: { children: (ctx: object) => ReactNode }) => children({}),
}))

vi.mock('../content-customization-drawer-host', () => ({
  ContentCustomizationDrawerHost: () => null,
}))

import { ContentDetailLayout } from '../../detail/page/content-detail-layout'
import { ContentDetailCustomizationProvider } from '../content-detail-customization-context'

function PageChromeActionsProbe() {
  const actions = useContext(PageChromeActionsContext)?.actions
  return <div data-testid="page-chrome-actions">{actions}</div>
}

function renderDetailChrome(ui: ReactElement) {
  return render(
    <MemoryRouter>
      <PageChromeActionsProvider>
        <PageChromeActionsProbe />
        {ui}
      </PageChromeActionsProvider>
    </MemoryRouter>,
  )
}

describe('ContentDetailCustomizationProvider', () => {
  it('registers View Changes before Edit when customization is modified', () => {
    renderDetailChrome(
      <ContentDetailCustomizationProvider
        contentTypeKey="classes"
        campaignId="campaign-1"
        entity={{
          id: 'srd-cc-5.2.1:fighter',
          name: 'Fighter',
          customization: {
            state: 'modified',
            storedPatch: 'present',
            hasDiagnostics: false,
            counts: { ...emptyOverlayChangeCounts(), changedValueCount: 1, totalCount: 1 },
            overlayVersion: 'overlay-token',
          },
        }}
      >
        <ContentDetailLayout
          contentTypeKey="classes"
          name="Fighter"
          imageName="Fighter"
          campaignId="campaign-1"
          editHref="/campaigns/campaign-1/classes/srd-cc-5.2.1:fighter/edit"
          pageShell={false}
        >
          <p>Body</p>
        </ContentDetailLayout>
      </ContentDetailCustomizationProvider>,
    )

    expect(screen.getByRole('button', { name: 'View Changes' })).toBeInTheDocument()
    const chrome = screen.getByTestId('page-chrome-actions')
    const buttons = chrome.querySelectorAll('button')
    expect(buttons[0]).toHaveTextContent('View Changes')
    expect(chrome.querySelector('a')).toHaveTextContent('Edit')
  })
})
