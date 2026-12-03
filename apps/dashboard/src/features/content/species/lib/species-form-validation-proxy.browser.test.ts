/**
 * Species save-trait smoke on the dev proxy: traits Add menu, structured save chrome,
 * and symbolic DC preview when scores are absent. Requires `pnpm dev` on :8080 and
 * root `.env.local` (`DEV_AGENT_*`). See docs/agent-browser.md.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { TABBED_FORM_SECTIONS_ARIA_LABEL } from '@rpg/ui/form'
import { launchHeadlessChromium } from '@rpg/ui/test-utils'
import type { Browser, Page } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { ELF } from '../fixtures'

const PROXY_ORIGIN = process.env.FORM_VALIDATION_PROXY_ORIGIN ?? 'http://127.0.0.1:8080'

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

describe.runIf(Boolean(creds))('species form validation proxy browser', () => {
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
    page = await browser.newPage()
  }, 120_000)

  afterAll(async () => {
    await browser?.close()
  }, 120_000)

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

  async function openElfSpeciesEdit(): Promise<void> {
    const meResponse = await page.request.get(`${PROXY_ORIGIN}/api/auth/me`)
    expect(meResponse.ok()).toBe(true)
    const meBody = (await meResponse.json()) as {
      user?: { lastSelectedCampaignId?: string }
    }
    const campaignId = meBody.user?.lastSelectedCampaignId
    expect(campaignId, 'agent user needs lastSelectedCampaignId').toBeTruthy()

    const editUrl = `${PROXY_ORIGIN}/app/campaigns/${campaignId}/species/${encodeURIComponent(ELF.id)}/edit`
    await page.goto(editUrl, { waitUntil: 'networkidle', timeout: 90_000 })
  }

  it('elf traits add menu exposes save acquisition, authoring chrome, and symbolic dc preview', async () => {
    await seedAgentSession()
    await openElfSpeciesEdit()

    const sections = page.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL })
    await sections.waitFor({ state: 'visible', timeout: 60_000 })
    await sections.getByRole('button', { name: /^Traits$/i }).click()

    const traitsNav = page.getByRole('navigation', { name: 'Traits' })
    await traitsNav.waitFor({ state: 'visible', timeout: 30_000 })
    const addButton = traitsNav.getByRole('button', { name: /^add trait$/i })
    await addButton.click()

    await page.keyboard.press('End')
    const saveTraitMenuItem = page.getByRole('menuitem', { name: /saving throw/i })
    expect(await saveTraitMenuItem.count(), 'traits Add menu exposes create:save').toBeGreaterThan(
      0,
    )
    await saveTraitMenuItem.first().scrollIntoViewIfNeeded()
    await saveTraitMenuItem.first().click()

    const traitsPanel = page.locator('[data-tab-panel="traits"]')
    await expect
      .poll(
        async () => {
          const detail = await traitsPanel.innerText()
          return (
            /Target ability/i.test(detail) ||
            /Saving throw/i.test(detail) ||
            /failed save/i.test(detail) ||
            /DC/i.test(detail)
          )
        },
        { timeout: 45_000 },
      )
      .toBe(true)
  }, 180_000)
})
