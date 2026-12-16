/**
 * Durable form-anatomy production screenshots (comfortable density, dev proxy :8080).
 * Run: pnpm --filter @rpg/dashboard exec vitest run --config vitest.node.config.ts \
 *   src/features/content/monsters/lib/statistics/__tests__/form-anatomy-production-screenshots.browser.test.ts \
 *   --testTimeout=240000 --hookTimeout=120000
 *
 * Output: apps/dashboard/docs/forms/baselines/form-anatomy/
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { TABBED_FORM_SECTIONS_ARIA_LABEL } from '@rpg/ui/form'
import { launchHeadlessChromium } from '@rpg/ui/test-utils'
import type { Browser, Page } from 'playwright'
import { afterAll, describe, expect, it } from 'vitest'

const PROXY_ORIGIN = process.env.FORM_VALIDATION_PROXY_ORIGIN ?? 'http://127.0.0.1:8080'
const REPO_ROOT = join(process.cwd(), '../..')
const OUT = join(REPO_ROOT, 'apps/dashboard/docs/forms/baselines/form-anatomy')

function loadDevAgentCreds(): { email: string; password: string } | null {
  const envPath = process.env.DEV_AGENT_ENV_FILE ?? join(REPO_ROOT, '.env.local')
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

async function resolveHarness(): Promise<{
  creds: { email: string; password: string } | null
  page: Page | null
  browser: Browser | null
}> {
  const creds = loadDevAgentCreds()
  if (!creds) return { creds: null, page: null, browser: null }
  if (!(await probeProxy())) return { creds, page: null, browser: null }
  try {
    const browser = await launchHeadlessChromium()
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    return { creds, page, browser }
  } catch {
    return { creds, page: null, browser: null }
  }
}

const harness = await resolveHarness()

describe.runIf(harness.page != null)('form anatomy production screenshots', () => {
  const { creds, page, browser } = harness as {
    creds: { email: string; password: string }
    page: Page
    browser: Browser
  }

  afterAll(async () => {
    await browser.close()
  }, 120_000)

  async function seedAgentSession(): Promise<void> {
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

  async function campaignBase(): Promise<string> {
    const meResponse = await page.request.get(`${PROXY_ORIGIN}/api/auth/me`)
    expect(meResponse.ok()).toBe(true)
    const meBody = (await meResponse.json()) as {
      user?: { lastSelectedCampaignId?: string }
    }
    const campaignId = meBody.user?.lastSelectedCampaignId
    expect(campaignId).toBeTruthy()
    return `${PROXY_ORIGIN}/app/campaigns/${campaignId}`
  }

  /** Active tab field column — excludes preview aside inside `main`. */
  function formSurface(): ReturnType<Page['locator']> {
    return page.locator('main [data-tab-panel][data-state="active"]').first()
  }

  /** Walk ancestors to scroll the first overflow host wrapping the active tab panel. */
  async function scrollFormPanelBy(deltaY: number): Promise<void> {
    await formSurface().evaluate((panel, dy) => {
      if (!panel) return
      let node: HTMLElement | null = panel as HTMLElement
      while (node) {
        const style = window.getComputedStyle(node)
        const scrollable =
          /(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 4
        if (scrollable) {
          node.scrollTop += dy
          return
        }
        node = node.parentElement
      }
      panel.scrollIntoView({ block: 'center' })
    }, deltaY)
    await page.waitForTimeout(350)
  }

  async function scrollIntoMainView(target: ReturnType<Page['locator']>): Promise<void> {
    const first = target.first()
    if (await first.isVisible({ timeout: 4_000 }).catch(() => false)) {
      await first.scrollIntoViewIfNeeded({ timeout: 30_000 })
    } else {
      for (let i = 0; i < 6; i += 1) {
        await scrollFormPanelBy(320)
        if (await first.isVisible({ timeout: 1_000 }).catch(() => false)) {
          await first.scrollIntoViewIfNeeded({ timeout: 15_000 })
          break
        }
      }
    }
    await page.waitForTimeout(400)
  }

  /** Active tab panel viewport after scroll — labels in README must match visible chrome. */
  async function shotMain(file: string): Promise<void> {
    mkdirSync(OUT, { recursive: true })
    const surface = formSurface()
    await surface.waitFor({ state: 'visible', timeout: 60_000 })
    await page.waitForTimeout(200)
    await surface.screenshot({ path: join(OUT, file) })
  }

  async function clickTab(name: string): Promise<void> {
    const sections = page.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL })
    await sections.getByRole('button', { name: new RegExp(`^${name}$`, 'i') }).click()
    await page.waitForTimeout(600)
  }

  async function setChallengeRatingToZero(): Promise<void> {
    const surface = formSurface()
    const challengeHeading = surface.getByRole('heading', { name: /^Challenge$/i })
    await scrollIntoMainView(challengeHeading)
    const crCombobox = surface.getByRole('combobox', { name: /^challenge rating$/i })
    await scrollIntoMainView(crCombobox)
    await crCombobox.click({ timeout: 15_000 })
    await page.getByRole('listbox').waitFor({ state: 'visible', timeout: 15_000 })
    await page.locator('[role="option"]').filter({ hasText: /^CR 0/ }).first().click()
    await page
      .getByRole('listbox')
      .waitFor({ state: 'hidden', timeout: 15_000 })
      .catch(() => undefined)
    await page.waitForTimeout(600)
    expect(await crCombobox.innerText()).toMatch(/^CR 0/)
  }

  it('captures high-signal anatomy surfaces', async () => {
    await seedAgentSession()
    const base = await campaignBase()

    await page.goto(`${base}/classes/${encodeURIComponent('srd-cc-5.2.1:barbarian')}/edit`, {
      waitUntil: 'networkidle',
      timeout: 90_000,
    })
    await clickTab('Basics')
    await scrollIntoMainView(
      formSurface()
        .getByRole('radio', { name: /^d12$/i })
        .or(formSurface().getByText('Hit die', { exact: true })),
    )
    await shotMain('class-barbarian-basics.png')

    const swarm = encodeURIComponent('srd-cc-5.2.1:swarm-of-insects')
    await page.goto(`${base}/monsters/${swarm}/edit`, {
      waitUntil: 'networkidle',
      timeout: 90_000,
    })
    await page.getByRole('textbox', { name: 'Name' }).waitFor({ state: 'visible', timeout: 60_000 })
    await clickTab('Identity')
    await shotMain('monster-swarm-identity.png')

    await clickTab('Statistics')
    const alternativeMovement = formSurface()
      .locator('span.ui-field-label--copy')
      .filter({ hasText: /^Alternative movement$/ })
    for (let i = 0; i < 24; i++) {
      if (
        await alternativeMovement
          .first()
          .isVisible({ timeout: 400 })
          .catch(() => false)
      )
        break
      await scrollFormPanelBy(420)
    }
    expect(await alternativeMovement.first().isVisible({ timeout: 20_000 })).toBe(true)
    await scrollIntoMainView(alternativeMovement)
    await shotMain('monster-swarm-statistics.png')

    await setChallengeRatingToZero()
    const zeroXpRegion = formSurface()
      .locator('[data-field-control-region]')
      .filter({ hasText: /^Awards 0 XP/ })
      .first()
    await scrollIntoMainView(zeroXpRegion)
    expect(await zeroXpRegion.isVisible({ timeout: 15_000 })).toBe(true)
    expect(await zeroXpRegion.getByRole('checkbox').isVisible()).toBe(true)
    await shotMain('monster-swarm-cr-zero-xp-slot.png')

    const knight = encodeURIComponent('srd-cc-5.2.1:knight')
    await page.goto(`${base}/monsters/${knight}/edit`, {
      waitUntil: 'networkidle',
      timeout: 90_000,
    })
    await clickTab('Actions')
    const multiattack = page.getByRole('button', { name: /multiattack/i }).first()
    expect(await multiattack.isVisible({ timeout: 15_000 })).toBe(true)
    await multiattack.click()
    await page.waitForTimeout(800)
    const sequenceHeading = formSurface().getByRole('heading', { name: /^Sequence$/i })
    await scrollIntoMainView(sequenceHeading)
    await shotMain('monster-knight-multiattack-detail.png')

    const hellHound = encodeURIComponent('srd-cc-5.2.1:hell-hound')
    await page.goto(`${base}/monsters/${hellHound}/edit`, {
      waitUntil: 'networkidle',
      timeout: 90_000,
    })
    await clickTab('Actions')
    const hellHoundMultiattack = page.getByRole('button', { name: /multiattack/i }).first()
    expect(await hellHoundMultiattack.isVisible({ timeout: 15_000 })).toBe(true)
    await hellHoundMultiattack.click()
    await page.waitForTimeout(800)
    const addReplacement = page.getByRole('button', { name: /add action replacement/i })
    expect(await addReplacement.isVisible({ timeout: 15_000 })).toBe(true)
    await addReplacement.click()
    await page.waitForTimeout(600)
    const replacementHeading = formSurface()
      .locator('span.ui-field-legend--subsection')
      .filter({ hasText: /^Action replacement$/ })
    for (let i = 0; i < 12 && !(await replacementHeading.isVisible().catch(() => false)); i += 1) {
      await scrollFormPanelBy(360)
    }
    expect(await replacementHeading.isVisible({ timeout: 15_000 })).toBe(true)
    await scrollIntoMainView(replacementHeading)
    await shotMain('monster-hell-hound-action-replacement.png')

    const fireBreath = page.getByRole('button', { name: /fire breath/i }).first()
    expect(await fireBreath.isVisible({ timeout: 15_000 })).toBe(true)
    await fireBreath.click()
    await page.waitForTimeout(800)

    const removeProficiency = formSurface().getByRole('button', {
      name: /remove proficiency bonus/i,
    })
    const includeProficiency = formSurface().getByRole('button', {
      name: /include proficiency bonus/i,
    })
    if (await removeProficiency.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await scrollIntoMainView(removeProficiency)
    } else {
      expect(await includeProficiency.isVisible({ timeout: 15_000 })).toBe(true)
      await includeProficiency.click()
      await page.waitForTimeout(500)
      expect(await removeProficiency.isVisible({ timeout: 15_000 })).toBe(true)
      await scrollIntoMainView(removeProficiency)
    }
    await shotMain('monster-hell-hound-save-proficiency.png')

    const lich = encodeURIComponent('srd-cc-5.2.1:lich')
    await page.goto(`${base}/monsters/${lich}/edit`, {
      waitUntil: 'networkidle',
      timeout: 90_000,
    })
    await clickTab('Actions')
    const disruptLife = page.getByRole('button', { name: /disrupt life/i }).first()
    expect(await disruptLife.isVisible({ timeout: 15_000 })).toBe(true)
    await disruptLife.click()
    await page.waitForTimeout(800)
    const turnLimitOpen = formSurface()
      .locator('p.ui-field-summary')
      .filter({ hasText: /^Can't take this action again until the start of its next turn$/ })
    const removeTurnLimit = formSurface().getByRole('button', { name: /remove turn limit/i })
    for (let i = 0; i < 12 && !(await turnLimitOpen.isVisible().catch(() => false)); i += 1) {
      await scrollFormPanelBy(360)
    }
    expect(await turnLimitOpen.isVisible({ timeout: 15_000 })).toBe(true)
    expect(await removeTurnLimit.isVisible({ timeout: 15_000 })).toBe(true)
    await scrollIntoMainView(turnLimitOpen)
    await shotMain('monster-lich-disrupt-life-turn-limit.png')
  }, 240_000)
})
