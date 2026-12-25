/**
 * Focused homebrew and system-overlay monster save regressions.
 *
 * Run from apps/dashboard:
 * pnpm exec vitest run --config vitest.node.config.ts \
 *   src/features/content/lib/forms/__tests__/save-lifecycle/form-dirty-qa-monster-dirty-after-save.browser.test.ts
 */
import { afterAll, expect, it } from 'vitest'
import type { APIRequestContext, Page } from 'playwright'
import {
  SYSTEM_OVERLAY_INTENT_FIELD,
  type CampaignListItem,
  type CreateCampaignResult,
} from '@rpg/contracts'
import { TABBED_FORM_SECTIONS_ARIA_LABEL } from '@rpg/ui/form'

import {
  buildCampaignContentAppUrl,
  fetchProxyCsrfToken,
  FORM_DIRTY_QA_SYSTEM_RECORD_IDS,
  resolveAgentLastSelectedCampaignId,
  resolveFormValidationProxyHarness,
  seedFormValidationProxySession,
} from '../form-validation-proxy.harness.lib'
import {
  cleanupFormDirtyQaHomebrewFixtures,
  createFormDirtyQaHomebrewFixtures,
  formDirtyQaRunId,
} from './form-dirty-qa-fixtures.lib'

const traitName = 'QA plain text trait'
const traitText = 'The monster leaves small footprints.'

const formDirtyQaHarness = await resolveFormValidationProxyHarness({
  viewport: { width: 1280, height: 900 },
})
const formDirtyQaHarnessReady =
  formDirtyQaHarness.browser != null &&
  formDirtyQaHarness.page != null &&
  formDirtyQaHarness.creds != null

function saveButton(page: Page) {
  return page.getByRole('button', { name: 'Save changes', exact: true })
}

async function assertCleanFooter(page: Page, label: string) {
  try {
    await page.waitForFunction(
      () =>
        ['Save changes', 'Discard changes'].every((label) =>
          Array.from(document.querySelectorAll('button')).some(
            (button) => button.textContent?.trim() === label && button.disabled,
          ),
        ),
      undefined,
      { timeout: 5_000 },
    )
  } catch (error) {
    const footer = await readFooterState(page)
    throw new Error(`${label}: footer ${JSON.stringify(footer)}`, {
      cause: error,
    })
  }
}

async function saveMonster(page: Page, entityPath: string, label: string) {
  const write = page.waitForResponse(
    (response) =>
      response.request().method() === 'PATCH' &&
      decodeURIComponent(new URL(response.url()).pathname) === entityPath,
    { timeout: 8_000 },
  )
  const [response] = await Promise.all([write, saveButton(page).click({ timeout: 5_000 })]).catch(
    async (error) => {
      throw new Error(
        `${label}: no completed monster write; ${await readSaveValidationDiagnostics(page)}`,
        {
          cause: error,
        },
      )
    },
  )
  expect(response.ok(), `${label}: HTTP ${response.status()} ${await response.text()}`).toBe(true)
  const { monsters } = (await response.json()) as {
    monsters: {
      sizes: string[]
      traits: { name: string; description?: string }[]
      catalogLayer: string
      overlayVersion?: string
      legendaryActions?: { actions: { id: string; available?: boolean }[] }
    }
  }
  await assertCleanFooter(page, label)
  return {
    ...monsters,
    requestBody: response.request().postDataJSON() as Record<string, unknown>,
  }
}

it.skipIf(!formDirtyQaHarnessReady)(
  'saves Sizes and a plain text trait, then removes the trait and saves cleanly',
  async () => {
    const { browser, creds, origin, page } = formDirtyQaHarness
    if (!browser || !page || !creds) return
    afterAllBrowser = browser
    page.setDefaultTimeout(7_000)
    page.setDefaultNavigationTimeout(25_000)
    await seedFormValidationProxySession({ request: page.request, origin, creds })
    const campaignId = await resolveAgentLastSelectedCampaignId({ request: page.request, origin })
    const fixtures = await createFormDirtyQaHomebrewFixtures({
      request: page.request,
      origin,
      campaignId,
      runId: formDirtyQaRunId(),
    })

    try {
      const monsterId = fixtures.monsterId
      if (!monsterId) throw new Error('Homebrew monster fixture missing')
      const editUrl = buildCampaignContentAppUrl(
        origin,
        campaignId,
        `monsters/${encodeURIComponent(monsterId)}/edit`,
      )
      const entityPath = `/api/campaigns/${campaignId}/content/monsters/${monsterId}`
      await page.goto(editUrl, { waitUntil: 'domcontentloaded' })
      await waitForMonsterEditChrome(page)
      await assertCleanFooter(page, 'Untouched editor')

      await clickTab(page, 'Identity')
      const medium = page.getByRole('checkbox', { name: 'Medium', exact: true })
      await medium.click()
      await openTraitsTab(page)
      await page.waitForURL((url) => url.searchParams.get('tab') === 'traits', { timeout: 7_000 })
      const traitsPanel = page.locator('[data-tab-panel="traits"]')
      await traitsPanel.getByRole('button', { name: 'Add', exact: true }).click()
      await page.getByRole('menuitem', { name: /custom trait/i }).click()
      await fillTraitInlineTitle(page, traitName).catch(async (error) => {
        throw new Error(`Cannot name the new trait:\n${await traitsPanel.ariaSnapshot()}`, {
          cause: error,
        })
      })
      await traitsPanel.getByRole('textbox', { name: 'Rules text' }).fill(traitText)
      const firstSave = await saveMonster(page, entityPath, 'Add trait and change Sizes')
      expect(firstSave.sizes).toContain('medium')
      expect(firstSave.traits).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            name: traitName,
            description: expect.stringContaining(traitText),
          }),
        ]),
      )

      await openTraitsTab(page)
      await page.waitForURL((url) => url.searchParams.get('tab') === 'traits', { timeout: 7_000 })
      const traitsNav = await traitsMasterDetailNav(page)
      const traitRow = traitsNav.locator('li').getByRole('button').filter({ hasText: traitName })
      await traitRow.click().catch(async (error) => {
        throw new Error(`Cannot find saved trait in the list:\n${await traitsNav.ariaSnapshot()}`, {
          cause: error,
        })
      })
      await page.getByRole('button', { name: `Actions for ${traitName}`, exact: true }).click()
      await page.getByRole('menuitem', { name: 'Delete trait', exact: true }).click()
      await page
        .getByRole('alertdialog')
        .getByRole('button', { name: 'Delete', exact: true })
        .click()
      await clickTab(page, 'Identity')
      await medium.click()

      const finalSave = await saveMonster(page, entityPath, 'Remove trait and restore Sizes')
      expect(finalSave.sizes).toEqual(['small'])
      expect(finalSave.traits).toEqual([])

      await page.reload({ waitUntil: 'domcontentloaded' })
      await waitForMonsterEditChrome(page)
      await assertCleanFooter(page, 'Reload after final save')
      await clickTab(page, 'Identity')
      expect(await medium.getAttribute('aria-checked')).toBe('false')
      expect(
        await page
          .getByRole('checkbox', { name: 'Small', exact: true })
          .getAttribute('aria-checked'),
      ).toBe('true')
      await openTraitsTab(page)
      await page.waitForURL((url) => url.searchParams.get('tab') === 'traits', { timeout: 7_000 })
      expect(await traitRow.count()).toBe(0)
    } finally {
      await cleanupFormDirtyQaHomebrewFixtures({ request: page.request, origin, fixtures })
    }
  },
  90_000,
)

const overlayCampaignName = 'QA system monster overlay save'
const overlayCampaignDescription = 'Dedicated dev fixture for the monster overlay save regression.'

async function resolveOverlayQaCampaign(request: APIRequestContext, origin: string) {
  const url = `${origin}/api/campaigns`
  const list = await request.get(url)
  expect(list.ok(), `List campaigns: HTTP ${list.status()}`).toBe(true)
  const { campaigns } = (await list.json()) as { campaigns: CampaignListItem[] }
  const existing = campaigns.find(
    (campaign) =>
      campaign.campaignRole === 'owner' &&
      campaign.rulesetId === 'srd-cc-5.2.1' &&
      campaign.identity.name === overlayCampaignName &&
      campaign.identity.description === overlayCampaignDescription,
  )
  if (existing) return existing.id

  // Campaign deletion is unavailable through the app. Reuse only this dedicated fixture.
  const csrfToken = await fetchProxyCsrfToken({ request, origin })
  const created = await request.post(url, {
    headers: { 'x-csrf-token': csrfToken },
    data: {
      name: overlayCampaignName,
      description: overlayCampaignDescription,
      rulesetId: 'srd-cc-5.2.1',
    },
  })
  expect(
    created.ok(),
    `Create overlay QA campaign: HTTP ${created.status()} ${await created.text()}`,
  ).toBe(true)
  const { campaign } = (await created.json()) as CreateCampaignResult
  return campaign.id
}

it.skipIf(!formDirtyQaHarnessReady)(
  'saves two system monster overlay edits and leaves a clean footer',
  async () => {
    const { browser, creds, origin, page } = formDirtyQaHarness
    if (!browser || !page || !creds) return

    try {
      page.setDefaultTimeout(7_000)
      page.setDefaultNavigationTimeout(25_000)
      await seedFormValidationProxySession({ request: page.request, origin, creds })
      const campaignId = await resolveOverlayQaCampaign(page.request, origin)
      const monsterId = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.monster
      const editUrl = buildCampaignContentAppUrl(
        origin,
        campaignId,
        `monsters/${encodeURIComponent(monsterId)}/edit`,
      )
      const entityPath = `/api/campaigns/${campaignId}/content/monsters/${monsterId}`
      await page.goto(editUrl, { waitUntil: 'domcontentloaded' })
      await waitForMonsterEditChrome(page)
      await assertCleanFooter(page, 'Untouched system monster')

      await clickTab(page, 'Identity')
      const sizeChips = page.getByRole('checkbox', {
        name: /^(Tiny|Small|Medium|Large|Huge|Gargantuan)$/,
      })
      const currentSizes = () =>
        sizeChips.and(page.locator('[aria-checked="true"]')).allTextContents()
      const originalSizes = await currentSizes()
      expect(originalSizes.length).toBeGreaterThan(0)
      const alternateSize = sizeChips.and(page.locator('[aria-checked="false"]')).first()
      const alternateLabel = (await alternateSize.innerText()).trim()
      const sizeChip = page.getByRole('checkbox', { name: alternateLabel, exact: true })

      await sizeChip.click()
      const modified = await saveMonster(page, entityPath, 'Change overlay Sizes')
      expect(modified.catalogLayer).toBe('system')
      expect(modified.requestBody).toHaveProperty(SYSTEM_OVERLAY_INTENT_FIELD)
      expect(modified.sizes).toContain(alternateLabel.toLowerCase())
      expect(typeof modified.overlayVersion).toBe('string')
      expect(modified.overlayVersion!.length).toBeGreaterThan(0)

      await sizeChip.click()
      const restored = await saveMonster(page, entityPath, 'Restore overlay Sizes')
      expect(restored.catalogLayer).toBe('system')
      expect(restored.requestBody).toHaveProperty(SYSTEM_OVERLAY_INTENT_FIELD)
      expect(restored.requestBody.expectedOverlayVersion).toBe(modified.overlayVersion)
      expect(restored.sizes).toEqual(originalSizes.map((label) => label.trim().toLowerCase()))

      await page.reload({ waitUntil: 'domcontentloaded' })
      await waitForMonsterEditChrome(page)
      await assertCleanFooter(page, 'Reload after restoring overlay Sizes')
      await clickTab(page, 'Identity')
      expect(await currentSizes()).toEqual(originalSizes)
    } finally {
      await browser.close()
    }
  },
  90_000,
)

let afterAllBrowser: Awaited<ReturnType<typeof resolveFormValidationProxyHarness>>['browser']
afterAll(async () => {
  await afterAllBrowser?.close()
})

async function clickTab(page: Page, name: 'Identity' | 'Traits' | 'Actions') {
  await page
    .getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL })
    .getByRole('button', { name, exact: true })
    .click()
  await page.locator(`[data-tab-panel="${name.toLowerCase()}"]`).waitFor({ state: 'visible' })
}

async function readFooterState(page: Page): Promise<{
  saveDisabled: boolean
  discardDisabled: boolean
  saveLabel: string
}> {
  const save = page
    .getByRole('button', { name: /^Save changes$|^Publish$|^Create monster$/i })
    .first()
  const discard = page.getByRole('button', { name: /^Discard changes$/i })
  await save.waitFor({ state: 'visible', timeout: 30_000 }).catch(() => undefined)
  const saveDisabled = await save.isDisabled().catch(() => true)
  const discardVisible = await discard.isVisible().catch(() => false)
  const discardDisabled = discardVisible ? await discard.isDisabled() : true
  const saveLabel = (await save.innerText().catch(() => '')) || ''
  return { saveDisabled, discardDisabled, saveLabel }
}

function traitsTabSurface(page: Page) {
  return page.locator('[data-tab-panel="traits"]')
}

async function traitsMasterDetailNav(page: Page) {
  const nav = page.getByRole('navigation', { name: /^Traits$/i })
  if (await nav.isVisible({ timeout: 2_000 }).catch(() => false)) {
    return nav
  }
  return traitsTabSurface(page)
}

async function openTraitsTab(page: Page): Promise<void> {
  await clickTab(page, 'Traits')
  await traitsTabSurface(page)
    .getByRole('button', { name: /^Add$/i })
    .first()
    .waitFor({ state: 'visible', timeout: 30_000 })
}

async function fillTraitInlineTitle(page: Page, label: string): Promise<void> {
  const traits = traitsTabSurface(page)
  const titleRow = traits.locator('[data-master-detail-title-row]').first()
  const openEditors = [
    titleRow.getByRole('textbox', { name: /^Name$/i }),
    titleRow.getByRole('textbox', { name: /^Custom name$/i }),
    traits.getByRole('textbox', { name: /^Name$/i }).last(),
    traits.getByRole('textbox', { name: /^Custom name$/i }).last(),
  ]
  for (const field of openEditors) {
    if (await field.isVisible({ timeout: 400 }).catch(() => false)) {
      await field.fill(label)
      await field.press('Enter')
      return
    }
  }
  const editTriggers = [
    titleRow.getByRole('button', { name: /^Edit name$/i }),
    titleRow.getByRole('button', { name: /^Edit custom name$/i }),
    page.getByRole('button', { name: /^Edit name$/i }),
    page.getByRole('button', { name: /^Edit custom name$/i }),
  ]
  for (const trigger of editTriggers) {
    if (await trigger.isVisible({ timeout: 800 }).catch(() => false)) {
      await trigger.click()
      break
    }
  }
  for (const field of openEditors) {
    if (await field.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await field.fill(label)
      await field.press('Enter')
      return
    }
  }
  throw new Error(`harness trait stamp: no Name/Custom name field visible for "${label}"`)
}

async function readSaveValidationDiagnostics(page: Page): Promise<string> {
  const alerts = await page
    .locator('[role=alert]')
    .allInnerTexts()
    .catch(() => [] as string[])
  const invalidCount = await page
    .locator('[aria-invalid="true"]')
    .count()
    .catch(() => 0)
  const invalidFields = await page
    .locator('[aria-invalid="true"]')
    .evaluateAll((nodes) =>
      nodes.slice(0, 12).map((node) => {
        const id = node.getAttribute('id')
        let labelText = ''
        if (id) {
          const label = document.querySelector(`label[for="${CSS.escape(id)}"]`)
          if (label?.textContent) labelText = label.textContent.trim()
        }
        const labelledBy = node.getAttribute('aria-labelledby')
        if (!labelText && labelledBy) {
          const label = document.getElementById(labelledBy)
          if (label?.textContent) labelText = label.textContent.trim()
        }
        return {
          tag: node.tagName,
          name: node.getAttribute('name'),
          id,
          ariaLabel: node.getAttribute('aria-label'),
          labelText: labelText || undefined,
        }
      }),
    )
    .catch(() => [] as Array<Record<string, string | undefined>>)
  return JSON.stringify({ alerts: alerts.slice(0, 8), invalidCount, invalidFields })
}

async function waitForMonsterEditChrome(page: Page): Promise<void> {
  await page.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL }).waitFor({
    state: 'visible',
    timeout: 60_000,
  })
  await page.getByRole('textbox', { name: 'Name' }).waitFor({ state: 'visible', timeout: 60_000 })
}

it.skipIf(!formDirtyQaHarnessReady)(
  'saves and reloads Lich Deathly Teleport availability and Sizes',
  async () => {
    const { browser, creds, origin, page } = formDirtyQaHarness
    if (!browser || !page || !creds) return

    try {
      page.setDefaultTimeout(10_000)
      page.setDefaultNavigationTimeout(30_000)
      await seedFormValidationProxySession({ request: page.request, origin, creds })
      const campaignId = await resolveOverlayQaCampaign(page.request, origin)
      const id = 'srd-cc-5.2.1:lich'
      const entityPath = `/api/campaigns/${campaignId}/content/monsters/${id}`
      await page.goto(
        buildCampaignContentAppUrl(origin, campaignId, `monsters/${encodeURIComponent(id)}/edit`),
        {
          waitUntil: 'domcontentloaded',
        },
      )
      const revealUnavailableMonsterActions = async () => {
        const showAll = page.getByRole('button', {
          name: 'Show all campaign availability states',
        })
        if (await showAll.isVisible().catch(() => false)) {
          await showAll.click()
          return
        }
        const hideUnavailable = page.getByRole('button', { name: 'Hide unavailable items' })
        if (await hideUnavailable.isVisible().catch(() => false)) {
          await hideUnavailable.click()
          await showAll.waitFor({ state: 'visible', timeout: 5_000 }).catch(() => undefined)
          if (await showAll.isVisible().catch(() => false)) await showAll.click()
        }
      }

      const openDeathlyTeleport = async () => {
        await clickTab(page, 'Actions')
        const actionsPanel = page.locator('[data-tab-panel="actions"]')
        await actionsPanel
          .getByRole('navigation', { name: 'Actions' })
          .waitFor({ state: 'visible', timeout: 30_000 })

        const deadline = Date.now() + 45_000
        while (Date.now() < deadline) {
          await revealUnavailableMonsterActions()
          const deathlyLabel = actionsPanel.locator('.text-style-label').filter({
            hasText: /^Deathly Teleport$/,
          })
          if (
            await deathlyLabel
              .first()
              .isVisible()
              .catch(() => false)
          ) {
            await deathlyLabel.first().locator('xpath=ancestor::button[1]').click()
            return
          }
          const row = actionsPanel.getByRole('button', { name: /Deathly Teleport/i }).first()
          if (await row.isVisible().catch(() => false)) {
            await row.scrollIntoViewIfNeeded()
            await row.click()
            return
          }
          await page.waitForTimeout(250)
        }
        throw new Error(
          `Deathly Teleport action row not found:\n${await actionsPanel.ariaSnapshot()}`,
        )
      }
      const toggleOff = async () => {
        await page.getByRole('button', { name: 'Actions for Deathly Teleport' }).click()
        const toggle = page.getByRole('switch', { name: 'Available in campaign' })
        expect(await toggle.getAttribute('aria-checked')).toBe('true')
        await toggle.click()
        await page.keyboard.press('Escape')
      }
      const reloadClean = async (label: string) => {
        await page.reload({ waitUntil: 'domcontentloaded' })
        await waitForMonsterEditChrome(page)
        await assertCleanFooter(page, label)
      }

      await waitForMonsterEditChrome(page)
      await assertCleanFooter(page, 'Untouched Lich')
      await openDeathlyTeleport()
      const makeAvailable = page.getByRole('button', { name: 'Make available', exact: true })
      if (await makeAvailable.isVisible()) {
        await makeAvailable.click()
        await saveMonster(page, entityPath, 'Restore dedicated QA fixture before testing')
        await openDeathlyTeleport()
      }
      await toggleOff()
      if (!(await makeAvailable.isVisible())) await openDeathlyTeleport()
      await makeAvailable.waitFor()
      expect(await saveButton(page).isEnabled()).toBe(true)
      await makeAvailable.click()
      await assertCleanFooter(page, 'Reverting availability before saving')
      await openDeathlyTeleport()
      await toggleOff()
      const disabled = await saveMonster(page, entityPath, 'Make Deathly Teleport unavailable')
      expect(
        disabled.legendaryActions?.actions.find((action) => action.id === 'deathly-teleport')
          ?.available,
      ).toBe(false)
      await reloadClean('Reload unavailable Deathly Teleport')
      await openDeathlyTeleport()
      await makeAvailable.click()
      const restored = await saveMonster(page, entityPath, 'Make Deathly Teleport available')
      expect(
        restored.legendaryActions?.actions.find((action) => action.id === 'deathly-teleport')
          ?.available,
      ).not.toBe(false)

      await clickTab(page, 'Identity')
      const large = page.getByRole('checkbox', { name: 'Large', exact: true })
      if ((await large.getAttribute('aria-checked')) === 'true') {
        await large.click()
        await saveMonster(page, entityPath, 'Restore dedicated QA fixture Sizes before testing')
        await clickTab(page, 'Identity')
      }
      expect(await large.getAttribute('aria-checked')).toBe('false')
      await large.click()
      const changed = await saveMonster(page, entityPath, 'Change Lich Sizes')
      expect(changed.sizes).toContain('large')
      await reloadClean('Reload updated Lich Sizes')
      await clickTab(page, 'Identity')
      expect(await large.getAttribute('aria-checked')).toBe('true')
      await large.click()
      const restoredSizes = await saveMonster(page, entityPath, 'Restore Lich Sizes')
      expect(restoredSizes.sizes).not.toContain('large')
    } finally {
      await browser.close()
    }
  },
  120_000,
)
