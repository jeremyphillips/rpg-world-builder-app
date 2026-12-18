/**
 * Focused homebrew monster save regression.
 *
 * Run from apps/dashboard:
 * pnpm exec vitest run --config vitest.node.config.ts \
 *   src/features/content/lib/forms/__tests__/save-lifecycle/form-dirty-qa-monster-dirty-after-save.browser.test.ts
 */
import { afterAll, expect, it } from 'vitest'
import type { Page } from 'playwright'

import {
  buildCampaignContentAppUrl,
  resolveAgentLastSelectedCampaignId,
  resolveFormValidationProxyHarness,
  seedFormValidationProxySession,
} from '../form-validation-proxy.harness.lib'
import {
  cleanupFormDirtyQaHomebrewFixtures,
  createFormDirtyQaHomebrewFixtures,
  formDirtyQaRunId,
} from './form-dirty-qa-fixtures.lib'
import {
  clickTab,
  enableLifecycleProbe,
  fillHarnessTraitInlineTitle,
  installLifecycleProbeInitScript,
  openTraitsTab,
  readFooterState,
  readLifecycleRecords,
  readSaveValidationDiagnostics,
  traitsMasterDetailNav,
  waitForMonsterEditChrome,
} from './form-dirty-qa-monster-matrix.browser.lib'

const traitName = 'QA plain text trait'
const traitText = 'The monster leaves small footprints.'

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
    const attempt = (await readLifecycleRecords(page)).at(-1)
    throw new Error(
      `${label}: footer ${JSON.stringify(footer)}; save trace ${JSON.stringify(attempt)}`,
      {
        cause: error,
      },
    )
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
    monsters: { sizes: string[]; traits: { name: string; description?: string }[] }
  }
  await assertCleanFooter(page, label)
  return monsters
}

it('saves Sizes and a plain text trait, then removes the trait and saves cleanly', async () => {
  const { browser, creds, origin, page } = await resolveFormValidationProxyHarness({
    viewport: { width: 1280, height: 900 },
  })
  if (!browser || !page || !creds)
    throw new Error('The local dev proxy, DEV_AGENT credentials, and headless browser are required')
  afterAllBrowser = browser
  page.setDefaultTimeout(7_000)
  page.setDefaultNavigationTimeout(25_000)
  await installLifecycleProbeInitScript(page)
  await seedFormValidationProxySession({ request: page.request, origin, creds })
  const campaignId = await resolveAgentLastSelectedCampaignId({ request: page.request, origin })
  const fixtures = await createFormDirtyQaHomebrewFixtures({
    request: page.request,
    origin,
    campaignId,
    runId: formDirtyQaRunId(),
    families: ['monster'],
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
    await enableLifecycleProbe(page)
    await assertCleanFooter(page, 'Untouched editor')

    await clickTab(page, 'Identity')
    const medium = page.getByRole('checkbox', { name: 'Medium', exact: true })
    await medium.click()
    await openTraitsTab(page)
    await page.waitForURL((url) => url.searchParams.get('tab') === 'traits', { timeout: 7_000 })
    const traitsPanel = page.locator('[data-tab-panel="traits"]')
    await traitsPanel.getByRole('button', { name: 'Add', exact: true }).click()
    await page.getByRole('menuitem', { name: /custom trait/i }).click()
    await fillHarnessTraitInlineTitle(page, traitName).catch(async (error) => {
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
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click()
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
      await page.getByRole('checkbox', { name: 'Small', exact: true }).getAttribute('aria-checked'),
    ).toBe('true')
    await openTraitsTab(page)
    await page.waitForURL((url) => url.searchParams.get('tab') === 'traits', { timeout: 7_000 })
    expect(await traitRow.count()).toBe(0)
  } finally {
    await cleanupFormDirtyQaHomebrewFixtures({ request: page.request, origin, fixtures })
  }
}, 90_000)

let afterAllBrowser: Awaited<ReturnType<typeof resolveFormValidationProxyHarness>>['browser']
afterAll(async () => {
  await afterAllBrowser?.close()
})
