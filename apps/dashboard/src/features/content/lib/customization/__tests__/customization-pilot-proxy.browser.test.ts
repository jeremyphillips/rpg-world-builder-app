/**
 * Mock-conformance spot checks for class, monster, and spell customization pilots on the dev proxy.
 * Requires `pnpm dev` on :8080 and root `.env.local` (`DEV_AGENT_*`). See docs/agent-browser.md.
 */
import type { APIRequestContext, Browser, Page } from 'playwright'
import { TABBED_FORM_SECTIONS_ARIA_LABEL } from '@rpg/ui/form'
import { loadSeedClasses } from '@rpg/catalog/classes'
import {
  EXPECTED_OVERLAY_VERSION_FIELD,
  SYSTEM_OVERLAY_INTENT_FIELD,
  type CampaignListItem,
  type CreateCampaignResult,
} from '@rpg/contracts'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { buildSystemOverlayUpdatePayload } from '../../forms/registry/build-system-overlay-intent'
import {
  buildCampaignContentAppUrl,
  fetchProxyCsrfToken,
  FORM_DIRTY_QA_SYSTEM_RECORD_IDS,
  resolveAgentLastSelectedCampaignId,
  resolveFormValidationProxyHarness,
  seedFormValidationProxySession,
} from '../../forms/__tests__/form-validation-proxy.harness.lib'
import { classOverlaySeed } from './pilot-form-ctx.lib'

const proxyHarness = await resolveFormValidationProxyHarness({
  viewport: { width: 1280, height: 900 },
})

const PILOT_OVERVIEW_PATHS = [
  { label: 'classes', suffix: 'classes' },
  { label: 'monsters', suffix: 'monsters' },
  { label: 'spells', suffix: 'spells' },
] as const

const ROLLOUT_OVERVIEW_PATHS = [
  { label: 'species', suffix: 'species' },
  { label: 'feats', suffix: 'feats' },
  { label: 'equipment weapons', suffix: 'equipment/weapons' },
  { label: 'skill-proficiencies', suffix: 'skill-proficiencies' },
] as const

const CUSTOMIZATION_FILTER_OVERVIEW_PATHS = [
  ...PILOT_OVERVIEW_PATHS,
  ...ROLLOUT_OVERVIEW_PATHS,
] as const

const customizationPilotCampaignName = 'QA customization pilot proxy'
const customizationPilotCampaignDescription =
  'Dedicated dev fixture for customization pilot mock-conformance browser checks.'

describe.runIf(proxyHarness.page != null)('customization pilot proxy browser', () => {
  const { creds, page, browser } = proxyHarness as {
    creds: { email: string; password: string }
    page: Page
    browser: Browser
  }

  const { origin } = proxyHarness as { origin: string }

  beforeAll(() => {
    page.setDefaultTimeout(15_000)
    page.setDefaultNavigationTimeout(90_000)
  })

  afterAll(async () => {
    await browser?.close()
  }, 120_000)

  async function openOverview(suffix: string): Promise<void> {
    await seedFormValidationProxySession({ request: page.request, origin, creds })
    const campaignId = await resolveAgentLastSelectedCampaignId({
      request: page.request,
      origin,
    })
    const url = buildCampaignContentAppUrl(origin, campaignId, suffix)
    await page.goto(url, { waitUntil: 'networkidle', timeout: 90_000 })
    await waitForOverviewReady()
  }

  async function openPilotCampaignSurfaceWithFreshClassesList(
    campaignId: string,
    pathSuffix: string,
    classId: string,
  ): Promise<void> {
    await seedFormValidationProxySession({ request: page.request, origin, creds })
    const classesPath = campaignClassesListApiPath(campaignId)
    const url = buildCampaignContentAppUrl(origin, campaignId, pathSuffix)

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90_000 })

    const listFetch = page.waitForResponse(
      (response) =>
        response.request().method() === 'GET' &&
        new URL(response.url()).pathname === classesPath &&
        response.ok(),
      { timeout: 90_000 },
    )
    await page.reload({ waitUntil: 'networkidle', timeout: 90_000 })
    const listResponse = await listFetch
    const listBody = (await listResponse.json()) as {
      classes?: { id: string; customization?: { state?: string } }[]
    }
    const classRow = listBody.classes?.find((row) => row.id === classId)
    expect(classRow?.customization?.state).toBe('modified')
  }

  async function waitForClassDetailReady(): Promise<void> {
    await page.getByRole('heading', { name: 'Fighter', exact: true }).waitFor({
      state: 'visible',
      timeout: 60_000,
    })
  }

  async function waitForOverviewReady(): Promise<void> {
    await page.getByRole('table').waitFor({ state: 'visible', timeout: 60_000 })
    await page
      .getByText(/\d+ results?/i)
      .first()
      .waitFor({ state: 'visible', timeout: 60_000 })
  }

  async function openAdvancedFilters(): Promise<void> {
    const toggle = page.getByRole('button', { name: /Additional filters/i })
    await toggle.waitFor({ state: 'visible', timeout: 60_000 })
    const expanded = await toggle.getAttribute('aria-expanded')
    if (expanded !== 'true') {
      await toggle.click()
    }
    const customizationFilter = page.getByRole('combobox', { name: /^Customization$/i })
    await customizationFilter.waitFor({ state: 'visible', timeout: 30_000 })
  }

  it.each(CUSTOMIZATION_FILTER_OVERVIEW_PATHS)(
    '$label overview exposes the Customization filter for managers (M3)',
    async ({ suffix }) => {
      await openOverview(suffix)
      await openAdvancedFilters()
      const customizationFilter = page.getByRole('combobox', { name: /^Customization$/i })
      expect(await customizationFilter.count()).toBeGreaterThan(0)
    },
  )

  it('unmodified system class edit omits Campaign changes card (M2 negative)', async () => {
    const campaignId = await resolveCustomizationPilotQaCampaign(page.request, origin)
    const classId = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.class
    await resetClassOverlayIfPresent(page.request, origin, campaignId, classId)

    const editUrl = buildCampaignContentAppUrl(
      origin,
      campaignId,
      `classes/${encodeURIComponent(classId)}/edit`,
    )
    await seedFormValidationProxySession({ request: page.request, origin, creds })
    await page.goto(editUrl, { waitUntil: 'networkidle', timeout: 90_000 })
    await waitForClassEditChrome(page)

    expect(await page.getByText('Campaign changes').count()).toBe(0)
    expect(await page.getByText('Modified', { exact: true }).count()).toBe(0)
  })

  it('modified system class edit shows Modified heading and Campaign changes card (M1/M2)', async () => {
    const campaignId = await resolveCustomizationPilotQaCampaign(page.request, origin)
    const classId = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.class
    await resetClassOverlayIfPresent(page.request, origin, campaignId, classId)

    await seedFormValidationProxySession({ request: page.request, origin, creds })
    const editUrl = buildCampaignContentAppUrl(
      origin,
      campaignId,
      `classes/${encodeURIComponent(classId)}/edit`,
    )
    const patched = await patchClassHitDieOverlay(page.request, origin, campaignId, classId)
    expect(patched.payload).toHaveProperty(SYSTEM_OVERLAY_INTENT_FIELD)

    await page.goto(editUrl, { waitUntil: 'networkidle', timeout: 90_000 })
    await waitForClassEditChrome(page)

    await page.getByText('Modified', { exact: true }).first().waitFor({
      state: 'visible',
      timeout: 15_000,
    })
    await page.getByText('Campaign changes').waitFor({ state: 'visible', timeout: 15_000 })
    await page.getByRole('button', { name: /Review changes/i }).waitFor({
      state: 'visible',
      timeout: 15_000,
    })

    try {
      const listRes = await page.request.get(
        `${origin}/api/campaigns/${campaignId}/content/classes`,
      )
      expect(listRes.ok()).toBe(true)
      const listBody = (await listRes.json()) as {
        classes?: { id: string; customization?: { state?: string } }[]
      }
      const fighterRow = listBody.classes?.find((row) => row.id === classId)
      expect(fighterRow?.customization?.state).toBe('modified')
    } finally {
      await resetClassOverlayIfPresent(
        page.request,
        origin,
        campaignId,
        classId,
        patched.overlayVersion,
      )
    }
  })

  it('modified system class list column shows Modified badge (M3 / B5-MOCK-02)', async () => {
    const campaignId = await resolveCustomizationPilotQaCampaign(page.request, origin)
    const classId = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.class
    await resetClassOverlayIfPresent(page.request, origin, campaignId, classId)

    const patched = await patchClassHitDieOverlay(page.request, origin, campaignId, classId)
    await waitForClassCustomizationState(page.request, origin, campaignId, classId, 'modified')

    try {
      await openPilotCampaignSurfaceWithFreshClassesList(campaignId, 'classes', classId)
      await waitForOverviewReady()
      const row = page.getByRole('row').filter({ hasText: /Fighter/i })
      await row.first().waitFor({ state: 'visible', timeout: 30_000 })
      await row.getByText('Modified', { exact: true }).first().waitFor({
        state: 'visible',
        timeout: 30_000,
      })
    } finally {
      await resetClassOverlayIfPresent(
        page.request,
        origin,
        campaignId,
        classId,
        patched.overlayVersion,
      )
    }
  })

  it('modified system class detail exposes View Changes before Edit (M4)', async () => {
    await seedFormValidationProxySession({ request: page.request, origin, creds })
    const campaignId = await resolveCustomizationPilotQaCampaign(page.request, origin)
    const classId = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.class
    await resetClassOverlayIfPresent(page.request, origin, campaignId, classId)

    const patched = await patchClassHitDieOverlay(page.request, origin, campaignId, classId)
    await waitForClassCustomizationState(page.request, origin, campaignId, classId, 'modified')

    try {
      await openPilotCampaignSurfaceWithFreshClassesList(campaignId, 'classes', classId)
      await page.getByRole('link', { name: 'Fighter', exact: true }).click()
      await waitForClassDetailReady()
      const viewChanges = page.getByRole('button', { name: 'View Changes' })
      await viewChanges.waitFor({ state: 'visible', timeout: 60_000 })
      const edit = page
        .getByRole('link', { name: /^Edit$/i })
        .or(page.getByRole('button', { name: /^Edit$/i }))
      expect(await edit.count()).toBeGreaterThan(0)
      const viewBox = await viewChanges.boundingBox()
      const editBox = (await await edit.first().boundingBox()) ?? viewBox
      if (viewBox && editBox) {
        expect(viewBox.x).toBeLessThan(editBox.x)
      }
    } finally {
      await resetClassOverlayIfPresent(
        page.request,
        origin,
        campaignId,
        classId,
        patched.overlayVersion,
      )
    }
  })

  it('Review changes opens Campaign changes drawer with comparison columns (M6 / B5-MOCK-03)', async () => {
    const campaignId = await resolveCustomizationPilotQaCampaign(page.request, origin)
    const classId = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.class
    await resetClassOverlayIfPresent(page.request, origin, campaignId, classId)

    await seedFormValidationProxySession({ request: page.request, origin, creds })
    await patchClassHitDieOverlay(page.request, origin, campaignId, classId)

    const editUrl = buildCampaignContentAppUrl(
      origin,
      campaignId,
      `classes/${encodeURIComponent(classId)}/edit`,
    )

    try {
      await page.goto(editUrl, { waitUntil: 'networkidle', timeout: 90_000 })
      await waitForClassEditChrome(page)
      await page.getByRole('button', { name: /Review changes/i }).click()
      const dialog = page.getByRole('dialog', { name: /Campaign changes/i })
      await dialog.waitFor({ state: 'visible', timeout: 30_000 })
      expect(await dialog.getByText('System default').count()).toBeGreaterThan(0)
      expect(await dialog.getByText('Campaign version').count()).toBeGreaterThan(0)
      expect(await dialog.getByText('Reset to system defaults').count()).toBeGreaterThan(0)
      expect(await dialog.getByRole('button', { name: 'Close' }).count()).toBeGreaterThan(0)
    } finally {
      await resetClassOverlayIfPresent(page.request, origin, campaignId, classId)
    }
  })
})

function campaignClassesListApiPath(campaignId: string): string {
  return `/api/campaigns/${campaignId}/content/classes`
}

async function waitForClassCustomizationState(
  request: APIRequestContext,
  origin: string,
  campaignId: string,
  classId: string,
  state: string,
): Promise<void> {
  const timeoutMs = 30_000
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    const res = await request.get(`${origin}${campaignClassesListApiPath(campaignId)}`)
    if (res.ok()) {
      const body = (await res.json()) as {
        classes?: { id: string; customization?: { state?: string } }[]
      }
      const row = body.classes?.find((entry) => entry.id === classId)
      if (row?.customization?.state === state) {
        return
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new Error(
    `Timed out waiting for ${classId} customization.state === "${state}" on campaign ${campaignId}`,
  )
}

async function resolveCustomizationPilotQaCampaign(
  request: APIRequestContext,
  origin: string,
): Promise<string> {
  const list = await request.get(`${origin}/api/campaigns`)
  expect(list.ok(), `List campaigns: HTTP ${list.status()}`).toBe(true)
  const { campaigns } = (await list.json()) as { campaigns: CampaignListItem[] }
  const existing = campaigns.find(
    (campaign) =>
      campaign.campaignRole === 'owner' &&
      campaign.rulesetId === 'srd-cc-5.2.1' &&
      campaign.identity.name === customizationPilotCampaignName &&
      campaign.identity.description === customizationPilotCampaignDescription,
  )
  if (existing) return existing.id

  const csrfToken = await fetchProxyCsrfToken({ request, origin })
  const created = await request.post(`${origin}/api/campaigns`, {
    headers: { 'x-csrf-token': csrfToken },
    data: {
      name: customizationPilotCampaignName,
      description: customizationPilotCampaignDescription,
      rulesetId: 'srd-cc-5.2.1',
    },
  })
  expect(
    created.ok(),
    `Create customization pilot campaign: HTTP ${created.status()} ${await created.text()}`,
  ).toBe(true)
  const { campaign } = (await created.json()) as CreateCampaignResult
  return campaign.id
}

async function fetchClassOverlayVersion(
  request: APIRequestContext,
  origin: string,
  campaignId: string,
  classId: string,
): Promise<string | null> {
  const res = await request.get(`${origin}/api/campaigns/${campaignId}/content/classes`)
  if (!res.ok()) return null
  const body = (await res.json()) as {
    classes?: { id: string; overlayVersion?: string | null }[]
  }
  const row = body.classes?.find((entry) => entry.id === classId)
  return row?.overlayVersion ?? null
}

async function resetClassOverlayIfPresent(
  request: APIRequestContext,
  origin: string,
  campaignId: string,
  classId: string,
  expectedOverlayVersion?: string | null,
): Promise<void> {
  const version =
    expectedOverlayVersion === undefined
      ? await fetchClassOverlayVersion(request, origin, campaignId, classId)
      : expectedOverlayVersion
  if (!version) return

  const csrfToken = await fetchProxyCsrfToken({ request, origin })
  const deleted = await request.delete(
    `${origin}/api/campaigns/${campaignId}/content/classes/${encodeURIComponent(classId)}/overlay`,
    {
      headers: {
        'x-csrf-token': csrfToken,
        'content-type': 'application/json',
      },
      data: { [EXPECTED_OVERLAY_VERSION_FIELD]: version },
    },
  )
  expect(
    deleted.ok() || deleted.status() === 404,
    `Reset class overlay: HTTP ${deleted.status()} ${await deleted.text()}`,
  ).toBe(true)
}

async function patchClassHitDieOverlay(
  request: APIRequestContext,
  origin: string,
  campaignId: string,
  classId: string,
): Promise<{ overlayVersion: string | null; payload: Record<string, unknown> }> {
  const fighter = loadSeedClasses('srd-cc-5.2.1').find((row) => row.slug === 'fighter')
  if (!fighter) throw new Error('Fighter seed missing for overlay patch')
  const seed = classOverlaySeed(fighter)
  const alternateHitDie = fighter.hitDie === 12 ? 10 : 12
  const draft = { ...seed, hitDie: alternateHitDie }
  const expectedOverlayVersion = await fetchClassOverlayVersion(
    request,
    origin,
    campaignId,
    classId,
  )
  const payload = buildSystemOverlayUpdatePayload({
    participantId: 'classes',
    catalogSeed: seed,
    baseline: seed,
    draft,
    validationIntent: 'publish',
    expectedOverlayVersion,
  })
  const csrfToken = await fetchProxyCsrfToken({ request, origin })
  const response = await request.patch(
    `${origin}/api/campaigns/${campaignId}/content/classes/${encodeURIComponent(classId)}`,
    {
      headers: {
        'x-csrf-token': csrfToken,
        'content-type': 'application/json',
      },
      data: payload,
    },
  )
  expect(
    response.ok(),
    `PATCH class overlay: HTTP ${response.status()} ${await response.text()}`,
  ).toBe(true)
  const body = (await response.json()) as {
    classes?: { overlayVersion?: string | null }
  }
  return {
    overlayVersion: body.classes?.overlayVersion ?? null,
    payload: payload as unknown as Record<string, unknown>,
  }
}

async function waitForClassEditChrome(page: Page): Promise<void> {
  await page.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL }).waitFor({
    state: 'visible',
    timeout: 60_000,
  })
  await page.getByRole('textbox', { name: 'Name' }).waitFor({ state: 'visible', timeout: 60_000 })
}
