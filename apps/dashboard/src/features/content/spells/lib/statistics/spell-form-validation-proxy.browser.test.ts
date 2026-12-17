/**
 * Structured spell save smoke on the dev proxy: resolution tab save authoring chrome
 * and save method / outcome signals in live preview and player-facing surfaces.
 * Requires `pnpm dev` on :8080 and root `.env.local` (`DEV_AGENT_*`). See docs/agent-browser.md.
 */
import { TABBED_FORM_SECTIONS_ARIA_LABEL } from '@rpg/ui/form'
import type { Browser, Locator, Page } from 'playwright'
import { afterAll, describe, expect, it } from 'vitest'

import { CONTENT_PREVIEW_AS_PLAYER_LABEL } from '../../../lib/forms/preview/content-form-preview-copy'
import {
  buildCampaignContentAppUrl,
  FORM_DIRTY_QA_SYSTEM_RECORD_IDS,
  resolveAgentLastSelectedCampaignId,
  resolveFormValidationProxyHarness,
  seedFormValidationProxySession,
} from '../../../lib/forms/test-utils/form-validation-proxy.harness.lib'

const SACRED_FLAME_SPELL_ID = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.spell

const proxyHarness = await resolveFormValidationProxyHarness({
  viewport: { width: 1440, height: 900 },
})

describe.runIf(proxyHarness.page != null)('spell form validation proxy browser', () => {
  const { creds, page, browser, origin } = proxyHarness as {
    creds: { email: string; password: string }
    page: Page
    browser: Browser
    origin: string
  }

  afterAll(async () => {
    await browser?.close()
  }, 120_000)

  async function resolveCampaignEditUrl(pathSuffix: string): Promise<string> {
    const campaignId = await resolveAgentLastSelectedCampaignId({
      request: page.request,
      origin,
    })
    return buildCampaignContentAppUrl(origin, campaignId, pathSuffix)
  }

  async function seedAgentSession() {
    await seedFormValidationProxySession({ request: page.request, origin, creds })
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
