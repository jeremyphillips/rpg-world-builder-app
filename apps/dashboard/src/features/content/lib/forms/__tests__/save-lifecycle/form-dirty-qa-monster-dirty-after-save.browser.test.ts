/**
 * Focused plan regression: monster Sizes + trait add/remove → single final Save → clean footer.
 *
 * Run:
 * pnpm --filter @rpg/dashboard exec vitest run --config vitest.node.config.ts \
 *   src/features/content/lib/forms/__tests__/save-lifecycle/form-dirty-qa-monster-dirty-after-save.browser.test.ts \
 *   --testTimeout=1800000 --hookTimeout=120000
 */
import { afterAll, describe, expect, it } from 'vitest'
import type { Browser, Page } from 'playwright'

import {
  buildCampaignContentAppUrl,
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
import {
  addSavingThrowTrait,
  deleteFirstAuthoredTrait,
  hardReloadEdit,
  installLifecycleProbeInitScript,
  probeTraitDeleteAffordance,
  readFooterState,
  readLifecycleRecords,
  readSaveValidationDiagnostics,
  saveWithLifecycleCapture,
  summarizeLifecycle,
  toggleFirstAlternateSize,
  waitForMonsterEditChrome,
  enableLifecycleProbe,
} from './form-dirty-qa-monster-matrix.browser.lib'

const DISPATCH_ID = 'wf-form-dirty-validation-qa-20261218T152405Z-14f863'
const SWARM_ID = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.monster

async function waitForCleanFooter(page: Page, timeoutMs = 45_000): Promise<void> {
  await page.waitForFunction(
    () => {
      const buttons = Array.from(document.querySelectorAll('button'))
      const save = buttons.find((b) => /^Save changes$/i.test(b.textContent ?? ''))
      const discard = buttons.find((b) => /^Discard changes$/i.test(b.textContent ?? ''))
      return save?.disabled === true && discard?.disabled === true
    },
    undefined,
    { timeout: timeoutMs },
  )
}

async function assertCleanFooter(page: Page, label: string): Promise<void> {
  await waitForCleanFooter(page)
  const footer = await readFooterState(page)
  expect(
    footer.saveDisabled && footer.discardDisabled,
    `${label}: expected clean footer, got ${JSON.stringify(footer)}`,
  ).toBe(true)
}

async function runPlanSequence(
  page: Page,
  editUrl: string,
  recordKind: 'homebrew' | 'system',
): Promise<{
  recordKind: 'homebrew' | 'system'
  editUrl: string
  firstSave: ReturnType<typeof summarizeLifecycle>
  finalSave: ReturnType<typeof summarizeLifecycle>
}> {
  await page.goto(editUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 })
  try {
    await waitForMonsterEditChrome(page)
  } catch (firstError) {
    await page.waitForLoadState('domcontentloaded').catch(() => undefined)
    try {
      await waitForMonsterEditChrome(page)
    } catch {
      const bodySnippet = await page
        .locator('body')
        .innerText()
        .catch(() => '(no body text)')
      throw new Error(
        `${recordKind}: monster edit chrome failed for ${page.url()}\n${String(firstError)}\n---\n${bodySnippet.slice(0, 1200)}`,
      )
    }
  }
  await enableLifecycleProbe(page)

  const footerAtOpen = await readFooterState(page)
  if (!footerAtOpen.saveDisabled || !footerAtOpen.discardDisabled) {
    try {
      await waitForCleanFooter(page, recordKind === 'system' ? 12_000 : 8_000)
    } catch {
      // Campaign overlay hydration may leave transient dirty chrome; saves assert hygiene.
    }
  }

  await toggleFirstAlternateSize(page)
  await addSavingThrowTrait(page)
  const { latest: firstLatest } = await saveWithLifecycleCapture(page)
  const firstSave = summarizeLifecycle(firstLatest)
  {
    const footAfterFirst = await readFooterState(page)
    if (!footAfterFirst.saveDisabled || !footAfterFirst.discardDisabled) {
      const lifecycleTail = (await readLifecycleRecords(page)).slice(-2)
      const validationDiagnostics =
        firstSave.channel === '—' ? await readSaveValidationDiagnostics(page) : undefined
      throw new Error(
        `${recordKind}: after first save (sizes + trait) footer dirty ${JSON.stringify(footAfterFirst)}; lifecycle channel=${firstSave.channel}; divergence=${firstSave.divergencePaths}; recentLifecycle=${JSON.stringify(lifecycleTail)}${validationDiagnostics ? `; validationDiagnostics=${validationDiagnostics}` : ''}`,
      )
    }
  }

  const affordance = await probeTraitDeleteAffordance(page, editUrl)
  if (affordance.kind !== 'delete-available') {
    throw new Error(
      `${recordKind}: cannot delete trait (${affordance.kind}${'rowLabel' in affordance ? ` on "${affordance.rowLabel}"` : ''})`,
    )
  }
  await deleteFirstAuthoredTrait(page, editUrl)
  await toggleFirstAlternateSize(page)

  const footerBeforeFinal = await readFooterState(page)
  expect(
    !footerBeforeFinal.saveDisabled || !footerBeforeFinal.discardDisabled,
    `${recordKind}: expected dirty footer before final save, got ${JSON.stringify(footerBeforeFinal)}`,
  ).toBe(true)

  const { latest: finalLatest } = await saveWithLifecycleCapture(page)
  const finalSave = summarizeLifecycle(finalLatest)

  {
    const footAfterFinal = await readFooterState(page)
    if (!footAfterFinal.saveDisabled || !footAfterFinal.discardDisabled) {
      throw new Error(
        `${recordKind}: after final save footer dirty ${JSON.stringify(footAfterFinal)}; lifecycle channel=${finalSave.channel}; divergence=${finalSave.divergencePaths}`,
      )
    }
  }

  await hardReloadEdit(page, editUrl)
  await assertCleanFooter(page, `${recordKind}: after reload`)

  return { recordKind, editUrl, firstSave, finalSave }
}

const proxyHarness = await resolveFormValidationProxyHarness({
  viewport: { width: 1280, height: 900 },
})

describe.runIf(proxyHarness.page != null)(
  `form dirty QA monster dirty-after-save (${DISPATCH_ID})`,
  () => {
    const { creds, page, browser, origin } = proxyHarness as {
      creds: { email: string; password: string }
      page: Page
      browser: Browser
      origin: string
    }

    afterAll(async () => {
      await browser.close()
    }, 120_000)

    it('plan sequence: homebrew then optional system overlay supplement', async () => {
      await installLifecycleProbeInitScript(page)
      await seedFormValidationProxySession({ request: page.request, origin, creds })
      const campaignId = await resolveAgentLastSelectedCampaignId({
        request: page.request,
        origin,
      })
      const runId = formDirtyQaRunId()
      const fixtures = await createFormDirtyQaHomebrewFixtures({
        request: page.request,
        campaignId,
        origin,
        runId,
        families: ['monster'],
      })
      const homebrewId = fixtures.monsterId
      if (!homebrewId) throw new Error('homebrew monster fixture missing')

      const homebrewEditUrl = buildCampaignContentAppUrl(
        origin,
        campaignId,
        `monsters/${encodeURIComponent(homebrewId)}/edit`,
      )

      const swarmEditUrl = buildCampaignContentAppUrl(
        origin,
        campaignId,
        `monsters/${encodeURIComponent(SWARM_ID)}/edit`,
      )

      try {
        const homebrewResult = await runPlanSequence(page, homebrewEditUrl, 'homebrew')
        if (homebrewResult.finalSave.divergencePaths !== '—') {
          expect(homebrewResult.finalSave.divergencePaths, 'homebrew post-save divergence').toBe(
            '—',
          )
        }

        const swarmEditUrl = buildCampaignContentAppUrl(
          origin,
          campaignId,
          `monsters/${encodeURIComponent(SWARM_ID)}/edit`,
        )
        try {
          await runPlanSequence(page, swarmEditUrl, 'system')
        } catch (systemError) {
          const systemMessage =
            systemError instanceof Error ? systemError.message : String(systemError)
          if (!systemMessage.includes('cannot delete trait')) {
            throw systemError
          }
          console.info(`[${DISPATCH_ID}] system supplement skipped: ${systemMessage}`)
        }
      } finally {
        await cleanupFormDirtyQaHomebrewFixtures({
          request: page.request,
          origin,
          fixtures,
        }).catch(() => undefined)
      }
    })
  },
)
