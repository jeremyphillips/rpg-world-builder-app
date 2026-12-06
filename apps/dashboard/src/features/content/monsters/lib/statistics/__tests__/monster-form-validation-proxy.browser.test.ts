/**
 * Full-route invalid-submit check on the monster edit route via the dev proxy.
 * Requires `pnpm dev` on :8080 and root `.env.local` (`DEV_AGENT_*`). See docs/agent-browser.md.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { TABBED_FORM_SECTIONS_ARIA_LABEL } from '@rpg/ui/form'
import { launchHeadlessChromium } from '@rpg/ui/test-utils'
import type { Browser, Locator, Page } from 'playwright'
import { afterAll, describe, expect, it } from 'vitest'

const PROXY_ORIGIN = process.env.FORM_VALIDATION_PROXY_ORIGIN ?? 'http://127.0.0.1:8080'
const SWARM_MONSTER_ID = 'srd-cc-5.2.1:swarm-of-insects'

function loadDevAgentCreds(): { email: string; password: string } | null {
  const envPath = process.env.DEV_AGENT_ENV_FILE ?? join(process.cwd(), '../..', '.env.local')
  if (!existsSync(envPath)) return null
  const text = readFileSync(envPath, 'utf8')
  const email = text.match(/^DEV_AGENT_EMAIL=(.+)$/m)?.[1]?.trim()
  const password = text.match(/^DEV_AGENT_PASSWORD=(.+)$/m)?.[1]?.trim()
  if (!email || !password) return null
  return { email, password }
}

async function probeProxy(): Promise<boolean> {
  try {
    const res = await fetch(`${PROXY_ORIGIN}/login`, { method: 'GET' })
    return res.ok
  } catch {
    return false
  }
}

async function resolveProxyHarness(): Promise<{
  creds: { email: string; password: string } | null
  page: Page | null
  browser: Browser | null
}> {
  const creds = loadDevAgentCreds()
  if (!creds) {
    return { creds: null, page: null, browser: null }
  }
  const proxyUp = await probeProxy()
  if (!proxyUp) {
    return { creds, page: null, browser: null }
  }
  try {
    const browser = await launchHeadlessChromium()
    const page = await browser.newPage()
    return { creds, page, browser }
  } catch {
    return { creds, page: null, browser: null }
  }
}

const proxyHarness = await resolveProxyHarness()

describe.runIf(proxyHarness.page != null)('monster form validation proxy browser', () => {
  const { creds, page, browser } = proxyHarness as {
    creds: { email: string; password: string }
    page: Page
    browser: Browser
  }

  afterAll(async () => {
    await browser.close()
  }, 120_000)

  async function resolveCampaignEditUrl(pathSuffix: string): Promise<string> {
    const meResponse = await page.request.get(`${PROXY_ORIGIN}/api/auth/me`)
    expect(meResponse.ok()).toBe(true)
    const meBody = (await meResponse.json()) as {
      user?: { lastSelectedCampaignId?: string }
    }
    const campaignId = meBody.user?.lastSelectedCampaignId
    expect(campaignId, 'agent user needs lastSelectedCampaignId').toBeTruthy()
    return `${PROXY_ORIGIN}/app/campaigns/${campaignId}/${pathSuffix}`
  }

  async function openSwarmMonsterEdit(): Promise<void> {
    const editUrl = await resolveCampaignEditUrl(
      `monsters/${encodeURIComponent(SWARM_MONSTER_ID)}/edit`,
    )
    await page.goto(editUrl, { waitUntil: 'networkidle', timeout: 90_000 })
  }

  async function openTraitsTab(): Promise<void> {
    const sections = page.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL })
    await sections.waitFor({ state: 'visible', timeout: 60_000 })
    await sections.getByRole('button', { name: /^Traits$/i }).click()
  }

  async function openTraitsAddMenu(): Promise<void> {
    await openTraitsTab()
    const addButton = page.getByRole('button', { name: /^add$/i })
    await addButton.waitFor({ state: 'visible', timeout: 30_000 })
    await addButton.click()
  }

  async function acquireDeathBurstPreset(): Promise<void> {
    const deathBurstEntry = page.getByRole('menuitem', { name: /death burst/i }).first()
    await deathBurstEntry.waitFor({ state: 'visible', timeout: 30_000 })
    await deathBurstEntry.click()

    const customPreset = page.getByRole('menuitem', { name: /custom configuration/i })
    const hasCustom = await customPreset.isVisible().catch(() => false)
    if (hasCustom) {
      await customPreset.click()
    }
  }

  function traitRowPreviewPanel(): Locator {
    return page
      .locator('.ui-panel')
      .filter({ has: page.getByText('Preview', { exact: true }) })
      .last()
  }

  async function seedAgentSession() {
    const csrfResponse = await page.request.get(`${PROXY_ORIGIN}/api/auth/csrf`)
    expect(csrfResponse.ok()).toBe(true)
    const csrfBody = (await csrfResponse.json()) as { csrfToken?: string }
    const csrfToken = csrfBody.csrfToken
    expect(csrfToken).toBeTruthy()

    const loginResponse = await page.request.post(`${PROXY_ORIGIN}/api/auth/login`, {
      headers: {
        'content-type': 'application/json',
        'x-csrf-token': csrfToken!,
      },
      data: { email: creds.email, password: creds.password },
    })
    expect(loginResponse.ok()).toBe(true)
  }

  it('empty name save shows identity validation, review, and focus', async () => {
    await seedAgentSession()

    await openSwarmMonsterEdit()

    const nameField = page.getByRole('textbox', { name: 'Name' })
    await nameField.waitFor({ state: 'visible', timeout: 60_000 })
    await nameField.fill('')
    await page.getByRole('button', { name: 'Save changes' }).click()

    await page.getByText(/name is required/i).waitFor({ state: 'visible', timeout: 15_000 })
    await page
      .getByRole('status')
      .getByText(/fields need attention/i)
      .waitFor({
        state: 'visible',
        timeout: 15_000,
      })
    await page.getByRole('button', { name: /review identity/i }).waitFor({ state: 'visible' })

    await page.waitForFunction(
      () => {
        const active = document.activeElement
        if (!active) return false
        const label =
          active.getAttribute('aria-label') ??
          (active instanceof HTMLInputElement ? active.labels?.[0]?.textContent : null)
        return typeof label === 'string' && /name/i.test(label)
      },
      undefined,
      { timeout: FORM_VALIDATION_FOCUS_BUDGET_MS },
    )
  }, 180_000)

  /**
   * Swarm save-trait smoke on the proxy: traits Add menu, Death Burst preset save chrome,
   * and row preview DC signal. Deeper mechanics stay in jsdom integration tests.
   */
  it('swarm death burst acquisition, save authoring, and row preview smoke', async () => {
    await seedAgentSession()
    await openSwarmMonsterEdit()
    await openTraitsAddMenu()

    const deathBurst = page.getByRole('menuitem', { name: /death burst/i })
    await deathBurst.waitFor({ state: 'visible', timeout: 30_000 })
    expect(await deathBurst.count()).toBeGreaterThan(0)

    await page.keyboard.press('End')
    const saveTraitMenuItem = page.getByRole('menuitem', { name: /saving throw/i })
    expect(await saveTraitMenuItem.count(), 'traits Add menu exposes create:save').toBeGreaterThan(
      0,
    )
    await saveTraitMenuItem.first().scrollIntoViewIfNeeded()
    await saveTraitMenuItem.first().waitFor({ state: 'visible', timeout: 15_000 })

    await acquireDeathBurstPreset()

    const savingThrowGroup = page.getByRole('group', { name: /Saving throw/i })
    await savingThrowGroup.waitFor({ state: 'visible', timeout: 30_000 })

    const targetAbility = page.getByRole('combobox', { name: /^Target ability$/i })
    await targetAbility.waitFor({ state: 'visible', timeout: 15_000 })
    const saveDcField = page.getByRole('spinbutton', { name: /^Save DC$/i })
    await saveDcField.waitFor({ state: 'visible', timeout: 15_000 })
    expect(await saveDcField.inputValue()).toBe('15')

    const rowPreview = traitRowPreviewPanel()
    await rowPreview.waitFor({ state: 'visible', timeout: 15_000 })
    await expect.poll(async () => rowPreview.innerText()).toMatch(/explodes when it dies/i)

    const traitsPanel = page.locator('[data-tab-panel="traits"]')
    await expect
      .poll(
        async () => {
          const detail = await traitsPanel.innerText()
          return /DC\s*\d+/i.test(detail) || (/Save DC/i.test(detail) && /\b15\b/.test(detail))
        },
        { timeout: 15_000 },
      )
      .toBe(true)
  }, 180_000)
})

/** Matches UI pilot reveal budget used in route integration tests. */
const FORM_VALIDATION_FOCUS_BUDGET_MS = 6_000
