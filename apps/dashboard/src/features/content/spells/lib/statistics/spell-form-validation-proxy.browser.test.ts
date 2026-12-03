/**
 * Structured spell save smoke on the dev proxy: resolution tab save authoring chrome
 * and save method / outcome signals in live preview and player-facing surfaces.
 * Requires `pnpm dev` on :8080 and root `.env.local` (`DEV_AGENT_*`). See docs/agent-browser.md.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { TABBED_FORM_SECTIONS_ARIA_LABEL } from '@rpg/ui/form'
import { launchHeadlessChromium } from '@rpg/ui/test-utils'
import type { Browser, Locator, Page } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { CONTENT_PREVIEW_AS_PLAYER_LABEL } from '../../../lib/forms/preview/content-form-preview-copy'

const PROXY_ORIGIN = process.env.FORM_VALIDATION_PROXY_ORIGIN ?? 'http://127.0.0.1:8080'
const SACRED_FLAME_SPELL_ID = 'srd-cc-5.2.1:sacred-flame'

function loadDevAgentCreds(): { email: string; password: string } | null {
  const envPath = join(process.cwd(), '../..', '.env.local')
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

const creds = loadDevAgentCreds()

describe.runIf(Boolean(creds))('spell form validation proxy browser', () => {
  let browser: Browser
  let page: Page

  beforeAll(async () => {
    const proxyUp = await probeProxy()
    if (!proxyUp) {
      throw new Error(
        `Dev proxy not reachable at ${PROXY_ORIGIN}. Run pnpm dev and use the proxy origin (docs/agent-browser.md).`,
      )
    }
    browser = await launchHeadlessChromium()
    page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  }, 120_000)

  afterAll(async () => {
    await browser?.close()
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
      data: { email: creds!.email, password: creds!.password },
    })
    expect(loginResponse.ok()).toBe(true)
  }

  async function openSacredFlameEdit(): Promise<void> {
    const editUrl = await resolveCampaignEditUrl(
      `spells/${encodeURIComponent(SACRED_FLAME_SPELL_ID)}/edit`,
    )
    await page.goto(editUrl, { waitUntil: 'networkidle', timeout: 90_000 })
  }

  async function openResolutionTab(): Promise<void> {
    const sections = page.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL })
    await sections.waitFor({ state: 'visible', timeout: 60_000 })
    await sections.getByRole('button', { name: /^Resolution$/i }).click()
  }

  function resolutionTabPanel(): Locator {
    return page.locator('[data-tab-panel="resolution"]')
  }

  /**
   * Tier A sacred-flame seed: structured DEX save resolution. Deeper mechanics stay in jsdom integration tests.
   */
  it('sacred flame save authoring chrome and save preview or facing smoke', async () => {
    await seedAgentSession()
    await openSacredFlameEdit()
    await openResolutionTab()

    const resolutionPanel = resolutionTabPanel()
    await resolutionPanel.waitFor({ state: 'visible', timeout: 60_000 })

    const methodField = page.getByRole('combobox', { name: /^Method$/i })
    await methodField.waitFor({ state: 'visible', timeout: 30_000 })
    await expect
      .poll(async () => methodField.innerText(), { timeout: 15_000 })
      .toMatch(/Saving throw/i)

    const saveAbilityField = page.getByRole('combobox', { name: /^Saving throw$/i })
    await saveAbilityField.waitFor({ state: 'visible', timeout: 15_000 })
    await expect
      .poll(async () => saveAbilityField.innerText(), { timeout: 15_000 })
      .toMatch(/Dexterity/i)

    const livePreview = page
      .locator('[data-tab-panel="resolution"]')
      .getByRole('status')
      .filter({ has: page.getByText('Preview', { exact: true }) })
    await livePreview.waitFor({ state: 'visible', timeout: 30_000 })

    await expect
      .poll(
        async () => {
          const previewText = await livePreview.innerText()
          return /Dexterity saving throw/i.test(previewText)
        },
        { timeout: 15_000 },
      )
      .toBe(true)

    await expect
      .poll(
        async () => {
          const detail = await resolutionPanel.innerText()
          return (
            /Failed save/i.test(detail) ||
            /Successful save/i.test(detail) ||
            /DC/i.test(detail) ||
            /Dexterity saving throw/i.test(detail)
          )
        },
        { timeout: 15_000 },
      )
      .toBe(true)

    const previewAsPlayer = page.getByRole('button', { name: CONTENT_PREVIEW_AS_PLAYER_LABEL })
    const hasPlayerPreview = await previewAsPlayer.isVisible().catch(() => false)
    if (hasPlayerPreview) {
      await previewAsPlayer.click()
      const facingDialog = page
        .getByRole('dialog')
        .filter({ hasText: CONTENT_PREVIEW_AS_PLAYER_LABEL })
      await facingDialog.waitFor({ state: 'visible', timeout: 15_000 })
      await expect
        .poll(
          async () => {
            const facingText = await facingDialog.innerText()
            return (
              /Dexterity saving throw/i.test(facingText) ||
              (/Resolution/i.test(facingText) && /Failed save/i.test(facingText))
            )
          },
          { timeout: 15_000 },
        )
        .toBe(true)
    }
  }, 180_000)
})
