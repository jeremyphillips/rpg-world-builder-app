/**
 * @vitest-environment jsdom
 */
import { useRef } from 'react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'

import { DEFAULT_CONTENT_CAMPAIGN_ACCESS } from '@rpg/contracts'

import { makeTestQueryClient } from '@/test/render'
import { makeContentFormCtx, TEST_CAMPAIGN_ID } from '../../lib/fixtures/content-form-ctx'
import { CHAMPION } from '../fixtures'
import { SubclassUnsavedEditsProvider } from '../hooks/subclass-unsaved-edits-context'
import { useSubclassUnsavedEditsBlocking } from '../hooks/use-subclass-unsaved-edits'
import { CampaignAccessFormProvider } from '../../lib/campaign-access/campaign-access-form-context'
import { SubclassDetailEditor } from '../components/subclasses/subclass-detail-editor'
import type { SubclassFormValues } from './subclasses/subclass-form-fields'
import { featureToFormRow } from './class-feature-form-fields'

vi.mock('../components/subclasses/subclass-editor-campaign-access-field', () => ({
  SubclassStagedCampaignAccessDialog: () => null,
}))

vi.mock('../components/subclasses/subclass-usage-references-section', () => ({
  SubclassUsageReferencesSection: () => null,
}))

beforeAll(() => {
  if (!HTMLElement.prototype.hasPointerCapture) {
    HTMLElement.prototype.hasPointerCapture = () => false
    HTMLElement.prototype.setPointerCapture = () => undefined
    HTMLElement.prototype.releasePointerCapture = () => undefined
  }
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = vi.fn()
  }
  if (!document.elementFromPoint) {
    document.elementFromPoint = () => null
  }
  const emptyClientRectList = {
    length: 0,
    item: () => null,
    [Symbol.iterator]: function* emptyRects() {
      yield* []
    },
  } as DOMRectList
  Range.prototype.getClientRects = () => emptyClientRectList
  Range.prototype.getBoundingClientRect = () =>
    ({
      width: 0,
      height: 0,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect
  Element.prototype.getClientRects = () => emptyClientRectList
  Element.prototype.getBoundingClientRect = () =>
    ({
      width: 0,
      height: 0,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect
  document.createRange = () => {
    const range = new Range()
    range.getBoundingClientRect = Element.prototype.getBoundingClientRect
    range.getClientRects = () => emptyClientRectList
    return range
  }
})

function SubclassUnsavedProbe() {
  const blocking = useSubclassUnsavedEditsBlocking()
  return <output data-subclass-unsaved={String(blocking)} />
}

describe('subclass detail leave dirty reporter', () => {
  it('stays clean on mount when feature description is undefined and toggles on edit', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const formCtx = makeContentFormCtx({ mode: 'edit' })
    const customEntityFeature = CHAMPION.features.find((feature) => feature.kind === 'custom')
    expect(customEntityFeature).toBeDefined()
    const defaultValues: SubclassFormValues = {
      name: 'Champion',
      tagline: '',
      description: '',
      features: [{ ...featureToFormRow(customEntityFeature!), description: undefined }],
    }

    function Harness() {
      const campaignAccessDialogRef = useRef<HTMLDivElement>(null)
      return (
        <QueryClientProvider client={makeTestQueryClient()}>
          <SubclassUnsavedEditsProvider>
            <SubclassUnsavedProbe />
            <CampaignAccessFormProvider>
              <SubclassDetailEditor
                renderShell={(body) => body}
                subclassId="sub_existing"
                classId={CHAMPION.classId}
                campaignId={formCtx.campaignId ?? TEST_CAMPAIGN_ID}
                entity={{ ...CHAMPION, campaignAccess: DEFAULT_CONTENT_CAMPAIGN_ACCESS }}
                defaultValues={defaultValues}
                formCtx={formCtx}
                defaultFeatureLevel={3}
                campaignAccessDialogRef={campaignAccessDialogRef}
                onValuesChange={() => undefined}
                onAvailabilityChange={() => undefined}
                onSave={async () => undefined}
              />
            </CampaignAccessFormProvider>
          </SubclassUnsavedEditsProvider>
        </QueryClientProvider>
      )
    }

    render(<Harness />)

    const unsavedProbe = () =>
      document.querySelector('[data-subclass-unsaved]')?.getAttribute('data-subclass-unsaved')

    await waitFor(() => {
      expect(unsavedProbe()).toBe('false')
    })

    const featureItem = await screen.findByRole('group', { name: /Improved Critical/i })
    const expandTrigger = screen.queryByRole('button', { name: /Expand .*Improved Critical/i })
    if (expandTrigger?.getAttribute('aria-expanded') === 'false') {
      await user.click(expandTrigger)
    }

    const description = await waitFor(() =>
      within(featureItem).getByRole('textbox', { name: /^Description$/i }),
    )

    await user.click(description)
    await user.keyboard('Crit on 19')
    await waitFor(() => {
      expect(description.textContent).toContain('Crit on 19')
      expect(unsavedProbe()).toBe('true')
    })

    await user.clear(description)
    await waitFor(() => {
      expect(unsavedProbe()).toBe('false')
    })
  })
})
