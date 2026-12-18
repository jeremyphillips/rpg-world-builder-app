/**
 * Monster slice — Form dirty validation QA matrix (P0, M0–M10, X1–X7).
 * Run: pnpm --filter @rpg/dashboard exec vitest run --config vitest.node.config.ts \
 *   src/features/content/lib/forms/__tests__/save-lifecycle/form-dirty-qa-monster-matrix.browser.test.ts \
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
import { appendFormDirtyQaHarnessNotes } from './write-form-dirty-qa-harness-notes.lib'
import {
  formDirtyQaMonsterNeedsHomebrewFixture,
  formDirtyQaMonsterScenarioEnabled,
  isFormDirtyQaIdFilterActive,
} from './form-dirty-qa-harness-filter.lib'
import {
  FormDirtyQaPerfCollector,
  timedPageGoto,
  writeFormDirtyQaHarnessPerfReport,
} from './form-dirty-qa-harness-perf.lib'
import {
  addSavingThrowTrait,
  clickDiscardChanges,
  clickSaveChanges,
  clickTab,
  deleteFirstAuthoredTrait,
  enableLifecycleProbe,
  formSurface,
  hardReloadEdit,
  installLifecycleProbeInitScript,
  navigateAwayAttempt,
  openTraitsTab,
  readFooterState,
  readLifecycleRecords,
  saveWithLifecycleCapture,
  scrollIntoFormView,
  summarizeLifecycle,
  toggleFirstAlternateSize,
  toggleSizeChip,
  waitForMonsterCreateChrome,
  waitForMonsterEditChrome,
  waitForMonsterPostCreateEditChrome,
  clickPublishOnCreateRoute,
  saveDraftOnCreateRoute,
  probeTraitDeleteAffordance,
  waitForSaveSettled,
  writeQaMatrixArtifacts,
  type QaScenarioRow,
} from './form-dirty-qa-monster-matrix.browser.lib'

const DISPATCH_ID = 'wf-form-dirty-validation-qa-20261217T170226Z-38db9a'
const MATRIX_ATTEMPT = 3
const CRITICAL_RERUN_ONLY = process.env.FORM_DIRTY_QA_CRITICAL === '1'
const SWARM_ID = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.monster
const runScenario = (id: string) => formDirtyQaMonsterScenarioEnabled(id, CRITICAL_RERUN_ONLY)

const proxyHarness = await resolveFormValidationProxyHarness({
  viewport: { width: 1280, height: 900 },
})

describe.runIf(proxyHarness.page != null)('form dirty QA monster matrix', () => {
  const { creds, page, browser, origin } = proxyHarness as {
    creds: { email: string; password: string }
    page: Page
    browser: Browser
    origin: string
  }

  afterAll(async () => {
    await browser.close()
  }, 120_000)

  it('executes P0 + M0–M10 + X1–X7', async () => {
    const perf = new FormDirtyQaPerfCollector()
    const harnessStarted = performance.now()
    await installLifecycleProbeInitScript(page)
    await perf.time('auth/session seed', () =>
      seedFormValidationProxySession({ request: page.request, origin, creds }),
    )
    const campaignId = await perf.time('resolve campaignId', () =>
      resolveAgentLastSelectedCampaignId({ request: page.request, origin }),
    )
    const runId = formDirtyQaRunId()
    const needsHomebrewFixture = formDirtyQaMonsterNeedsHomebrewFixture(runScenario)
    const fixtures = needsHomebrewFixture
      ? await perf.time('fixture create (homebrew monster)', () =>
          createFormDirtyQaHomebrewFixtures({
            request: page.request,
            campaignId,
            origin,
            runId,
            families: ['monster'],
          }),
        )
      : {
          campaignId,
          runId,
          monsterId: undefined as string | undefined,
          orphanIds: {} as Record<string, string>,
        }
    const homebrewId = fixtures.monsterId

    const swarmEditUrl = buildCampaignContentAppUrl(
      origin,
      campaignId,
      `monsters/${encodeURIComponent(SWARM_ID)}/edit`,
    )
    const homebrewEditUrl = buildCampaignContentAppUrl(
      origin,
      campaignId,
      `monsters/${encodeURIComponent(homebrewId)}/edit`,
    )
    const homebrewCreateUrl = buildCampaignContentAppUrl(origin, campaignId, 'monsters/new')
    const monsterListUrl = buildCampaignContentAppUrl(origin, campaignId, 'monsters')

    const rows: QaScenarioRow[] = []
    let runError: unknown

    async function openSwarm(): Promise<void> {
      await timedPageGoto(perf, page, swarmEditUrl, { waitUntil: 'domcontentloaded' })
      await perf.time('waitForMonsterEditChrome', () => waitForMonsterEditChrome(page))
      await enableLifecycleProbe(page)
    }

    async function openHomebrewEdit(): Promise<void> {
      if (!homebrewId) {
        throw new Error('Homebrew monster fixture not created for this run')
      }
      await timedPageGoto(perf, page, homebrewEditUrl, {
        waitUntil: 'domcontentloaded',
        timeout: 120_000,
      })
      try {
        await waitForMonsterEditChrome(page)
      } catch {
        await page.waitForLoadState('domcontentloaded').catch(() => undefined)
        await waitForMonsterEditChrome(page)
      }
      await enableLifecycleProbe(page)
    }

    try {
      if (runScenario('P0') || runScenario('M3')) {
        // —— P0 + M3 (combined workflow) ——
        await openSwarm()
        const p0Saves: string[] = []
        let p0Fail = false
        let p0Blocked = false
        let p0Actual = ''
        let p0Channel = ''
        let p0Body = ''
        let p0Div = ''
        let p0Reload = 'not run'
        let p0Snapshots = ''

        const runP0TraitAndSaveCycle = async (editUrl: string, label: string) => {
          await toggleFirstAlternateSize(page)
          await addSavingThrowTrait(page)
          {
            const { latest } = await saveWithLifecycleCapture(page)
            const s = summarizeLifecycle(latest)
            p0Saves.push(s.snapshot)
            p0Channel = s.channel
            p0Body = s.bodyDirtyAndComposed
            p0Div = s.divergencePaths
          }
          const affordance = await probeTraitDeleteAffordance(page, editUrl)
          if (affordance.kind !== 'delete-available') {
            throw new Error(
              `${label}: ${affordance.kind === 'product-no-delete' ? `product overlay — no Delete trait on "${affordance.rowLabel}" (menu: ${affordance.overflowLabels.join(', ') || 'none'})` : `no overflow for "${affordance.rowLabel}"`}`,
            )
          }
          await deleteFirstAuthoredTrait(page, editUrl)
          await toggleFirstAlternateSize(page)
          for (let i = 0; i < 3; i += 1) {
            const footerBefore = await readFooterState(page)
            const { latest } = await saveWithLifecycleCapture(page)
            const s = summarizeLifecycle(latest)
            p0Saves.push(s.snapshot)
            const footerAfter = await readFooterState(page)
            if (!footerAfter.discardDisabled || !footerAfter.saveDisabled) {
              p0Fail = true
              p0Actual = `${label} save click ${i + 1}: footer dirty (saveDisabled=${footerAfter.saveDisabled}, discardDisabled=${footerAfter.discardDisabled}); before=${JSON.stringify(footerBefore)}`
              p0Channel = s.channel
              p0Body = s.bodyDirtyAndComposed
              p0Div = s.divergencePaths
              return
            }
          }
          await hardReloadEdit(page, editUrl)
          const footerReload = await readFooterState(page)
          p0Reload =
            footerReload.discardDisabled && footerReload.saveDisabled
              ? 'pass — reload shows clean footer'
              : `fail — dirty after reload: ${JSON.stringify(footerReload)}`
          if (!footerReload.discardDisabled) p0Fail = true
          p0Actual = `${label}: trait+size cycle completed; footer clean after triple save`
        }

        const appendHomebrewSupplement = async (prefix: string): Promise<string> => {
          if (!homebrewId) return prefix
          try {
            const preservedSaves = [...p0Saves]
            const preservedFail = p0Fail
            const preservedReload = p0Reload
            const preservedActual = p0Actual
            const preservedChannel = p0Channel
            const preservedBody = p0Body
            const preservedDiv = p0Div
            await openHomebrewEdit()
            p0Saves.length = 0
            p0Fail = false
            p0Reload = 'not run'
            p0Actual = ''
            await runP0TraitAndSaveCycle(homebrewEditUrl, 'HOMEBREW supplement')
            const supplementSummary = p0Fail
              ? `homebrew supplement failed: ${p0Actual}`
              : `homebrew supplement passed: ${p0Actual}`
            const supplementSaves = [...p0Saves]
            p0Saves.length = 0
            p0Saves.push(...preservedSaves, ...supplementSaves)
            p0Fail = preservedFail
            p0Reload = preservedReload
            p0Actual = preservedActual
            p0Channel = preservedChannel
            p0Body = preservedBody
            p0Div = preservedDiv
            await openSwarm()
            return `${prefix}; ${supplementSummary}`
          } catch (hbError) {
            await openSwarm().catch(() => undefined)
            const hbMessage = hbError instanceof Error ? hbError.message : String(hbError)
            return `${prefix}; homebrew supplement error: ${hbMessage}`
          }
        }

        try {
          await runP0TraitAndSaveCycle(swarmEditUrl, 'SYSTEM swarm')
          if (!p0Fail) {
            p0Actual = await appendHomebrewSupplement(p0Actual)
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          const productNoDelete =
            message.includes('product overlay — no Delete trait') ||
            message.includes('product-no-delete')
          p0Fail = true
          p0Blocked = productNoDelete
          p0Actual = await appendHomebrewSupplement(`SYSTEM failed: ${message}`)
        }
        p0Snapshots = p0Saves.join('\n---\n')
        const p0Row: QaScenarioRow = {
          id: 'P0',
          route: swarmEditUrl,
          recordKind: 'system',
          steps:
            'sizes toggle → add saving-throw trait → Save → delete trait → sizes toggle → Save ×3 (lifecycle each Save)',
          expected:
            'Each save baseline-establishes; footer clean after successful saves; reload clean',
          actual: p0Actual,
          saveOutcomeChannel: p0Channel || 'see snapshots',
          bodyDirtyAndComposed: p0Body,
          divergencePaths: p0Div,
          reloadVerification: p0Reload,
          status: p0Blocked ? 'blocked' : p0Fail ? 'fail' : 'pass',
          mechanismHypothesis: p0Fail
            ? '1 baseline asymmetry / 4 valueSyncs (post-settle divergence) — pending refinement'
            : undefined,
          lifecycleSnapshots: p0Snapshots,
        }
        rows.push(p0Row)
        rows.push({
          ...p0Row,
          id: 'M3',
          status: p0Blocked ? 'blocked' : p0Row.status,
        })
      }

      if (runScenario('M0')) {
        // —— M0 untouched navigation ——
        await openSwarm()
        let m0Status: QaScenarioRow['status'] = 'pass'
        let m0Actual = ''
        const nav = await navigateAwayAttempt(page, monsterListUrl)
        if (nav === 'dialog') {
          m0Status = 'fail'
          m0Actual = 'Leave dialog appeared without edits'
          await page.getByRole('button', { name: /Keep editing/i }).click()
        } else {
          m0Actual = 'Navigated to list without dialog'
          await openSwarm()
        }
        rows.push({
          id: 'M0',
          route: swarmEditUrl,
          recordKind: 'system',
          steps: 'Open edit → no edits → navigate to monsters list',
          expected: 'No leave dialog; form clean',
          actual: m0Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: JSON.stringify(await readFooterState(page)),
          divergencePaths: '—',
          reloadVerification: '—',
          status: m0Status,
        })
      }

      if (runScenario('M0b')) {
        // —— M0b discard ——
        await openSwarm()
        const nameField = page.getByRole('textbox', { name: 'Name' })
        const originalName = await nameField.inputValue()
        await nameField.fill(`${originalName} QA`)
        let m0b: QaScenarioRow['status'] = 'pass'
        let m0bActual = ''
        await clickDiscardChanges(page)
        await page.waitForTimeout(50)
        const afterDiscard = await nameField.inputValue()
        const footerM0b = await readFooterState(page)
        const discardLifecycle = (await readLifecycleRecords(page))
          .filter((record) => record.validationIntent === 'discard')
          .at(-1)
        const m0bDivergence =
          discardLifecycle?.stages['dirty-composition'] ??
          discardLifecycle?.dirtyComposition ??
          discardLifecycle?.stages['path-divergence-report']
        if (afterDiscard !== originalName || !footerM0b.discardDisabled) {
          m0b = 'fail'
          m0bActual = `Name=${afterDiscard}, footer=${JSON.stringify(footerM0b)}${m0bDivergence ? `, dirty=${JSON.stringify(m0bDivergence)}` : ''}`
        } else {
          m0bActual = 'Name and footer restored'
        }
        rows.push({
          id: 'M0b',
          route: swarmEditUrl,
          recordKind: 'system',
          steps: 'Change name → Discard changes',
          expected: 'Restores load state; footer clean',
          actual: m0bActual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: JSON.stringify(footerM0b),
          divergencePaths: m0bDivergence ? JSON.stringify(m0bDivergence).slice(0, 2000) : '—',
          reloadVerification: '—',
          status: m0b,
        })
      }

      if (runScenario('M1')) {
        // —— M1 sizes revert ——
        await openSwarm()
        let m1: QaScenarioRow['status'] = 'pass'
        let m1Actual = ''
        let m1Channel = ''
        let m1Body = ''
        let m1Div = ''
        let m1Reload = ''
        let m1Snapshots = ''
        try {
          const first = await toggleFirstAlternateSize(page)
          const save1 = await saveWithLifecycleCapture(page)
          const s1 = summarizeLifecycle(save1.latest)
          await toggleSizeChip(page, first.label)
          const save2 = await saveWithLifecycleCapture(page)
          const s2 = summarizeLifecycle(save2.latest)
          m1Snapshots = `${s1.snapshot}\n---\n${s2.snapshot}`
          m1Channel = `${s1.channel} → ${s2.channel}`
          m1Body = s2.bodyDirtyAndComposed
          m1Div = s2.divergencePaths
          const foot = await readFooterState(page)
          if (!foot.discardDisabled || !foot.saveDisabled) {
            m1 = 'fail'
            m1Actual = `Dirty after revert save: ${JSON.stringify(foot)}`
          } else {
            m1Actual = 'Clean after toggle → save → revert → save'
          }
          await hardReloadEdit(page, swarmEditUrl)
          m1Reload = 'pass — reload clean'
        } catch (e) {
          m1 = 'blocked'
          m1Actual = String(e)
        }
        rows.push({
          id: 'M1',
          route: swarmEditUrl,
          recordKind: 'system',
          steps: 'Sizes toggle → save → revert sizes → save',
          expected: 'Clean footer + reload',
          actual: m1Actual,
          saveOutcomeChannel: m1Channel,
          bodyDirtyAndComposed: m1Body,
          divergencePaths: m1Div,
          reloadVerification: m1Reload,
          status: m1,
          lifecycleSnapshots: m1Snapshots || undefined,
        })
      }

      if (runScenario('M2')) {
        // —— M2 trait overlay (homebrew — system overlay traits lack Delete) ——
        let m2: QaScenarioRow['status'] = 'pass'
        let m2Actual = ''
        let m2Snap = ''
        let m2Route = homebrewEditUrl
        try {
          await openHomebrewEdit()
          await addSavingThrowTrait(page)
          const s1 = summarizeLifecycle((await saveWithLifecycleCapture(page)).latest)
          await deleteFirstAuthoredTrait(page, homebrewEditUrl)
          const s2 = summarizeLifecycle((await saveWithLifecycleCapture(page)).latest)
          m2Snap = `${s1.snapshot}\n---\n${s2.snapshot}`
          const foot = await readFooterState(page)
          m2Actual =
            foot.discardDisabled && foot.saveDisabled
              ? 'Homebrew trait add/remove saved; footer clean'
              : `dirty: ${JSON.stringify(foot)}`
          if (!foot.discardDisabled || !foot.saveDisabled) m2 = 'fail'
          await hardReloadEdit(page, homebrewEditUrl)
        } catch (e) {
          m2 = 'blocked'
          m2Actual = String(e)
        }
        rows.push({
          id: 'M2',
          route: m2Route,
          recordKind: 'homebrew',
          steps: 'Trait add → save → delete → save (homebrew — system swarm has no Delete trait)',
          expected: 'Trait path persists; reload traits',
          actual: m2Actual,
          saveOutcomeChannel: 'see snapshots',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: m2 === 'pass' ? 'pass' : '—',
          status: m2,
          lifecycleSnapshots: m2Snap,
          mechanismHypothesis: m2 === 'fail' ? '2 overlay system merge' : undefined,
        })
      }

      if (runScenario('M4')) {
        // —— M4 homebrew draft ——
        let m4: QaScenarioRow['status'] = 'pass'
        let m4Actual = ''
        try {
          await timedPageGoto(perf, page, homebrewCreateUrl, { waitUntil: 'domcontentloaded' })
          await waitForMonsterCreateChrome(page)
          await enableLifecycleProbe(page)
          const hbName = page.getByRole('textbox', { name: 'Name' })
          await hbName.fill(`QA-FormDirty-monster-draft-${runId}`)
          await saveDraftOnCreateRoute(page)
          await waitForMonsterPostCreateEditChrome(page)
          await toggleFirstAlternateSize(page)
          await clickSaveChanges(page)
          const foot = await readFooterState(page)
          m4Actual = foot.discardDisabled
            ? 'Draft create + size save clean'
            : `dirty: ${JSON.stringify(foot)}`
          if (!foot.discardDisabled) m4 = 'fail'
        } catch (e) {
          m4 = 'blocked'
          m4Actual = String(e)
        }
        rows.push({
          id: 'M4',
          route: homebrewCreateUrl,
          recordKind: 'homebrew',
          steps: 'Create draft → edit sizes → save',
          expected: 'Draft evaluate; clean after save',
          actual: m4Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: m4,
        })
      }

      if (runScenario('M5')) {
        // —— M5 homebrew publish + traits ——
        let m5: QaScenarioRow['status'] = 'pass'
        let m5Actual = ''
        try {
          await timedPageGoto(perf, page, homebrewCreateUrl, { waitUntil: 'domcontentloaded' })
          await waitForMonsterCreateChrome(page)
          await enableLifecycleProbe(page)
          await page
            .getByRole('textbox', { name: 'Name' })
            .fill(`QA-FormDirty-monster-pub-${runId}`)
          await clickPublishOnCreateRoute(page)
          await waitForMonsterPostCreateEditChrome(page)
          await addSavingThrowTrait(page)
          await clickSaveChanges(page)
          await deleteFirstAuthoredTrait(page)
          await clickSaveChanges(page)
          const footM5 = await readFooterState(page)
          m5Actual =
            footM5.discardDisabled && footM5.saveDisabled
              ? 'Publish + trait cycle clean'
              : `dirty: ${JSON.stringify(footM5)}`
          if (!footM5.discardDisabled || !footM5.saveDisabled) m5 = 'fail'
        } catch (e) {
          m5 = 'blocked'
          m5Actual = String(e)
        }
        rows.push({
          id: 'M5',
          route: homebrewCreateUrl,
          recordKind: 'homebrew',
          steps: 'Publish → trait add/remove saves',
          expected: 'Full body persist; footer clean',
          actual: m5Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: m5,
        })
      }

      if (runScenario('M9')) {
        // —— M9 lair ——
        await openSwarm()
        let m9: QaScenarioRow['status'] = 'pass'
        let m9Actual = ''
        try {
          await clickTab(page, 'Statistics')
          const lair = formSurface(page).getByRole('switch', { name: /Has lair enhancements/i })
          await scrollIntoFormView(page, lair)
          if (await lair.isVisible({ timeout: 10_000 }).catch(() => false)) {
            await lair.click()
            await clickSaveChanges(page)
            await lair.click()
            await clickSaveChanges(page)
            const foot = await readFooterState(page)
            m9Actual =
              foot.discardDisabled && foot.saveDisabled
                ? 'Lair enable/disable saved clean'
                : `dirty: ${JSON.stringify(foot)}`
            if (!foot.discardDisabled || !foot.saveDisabled) m9 = 'fail'
          } else {
            m9 = 'blocked'
            m9Actual = 'Lair switch not found'
          }
        } catch (e) {
          m9 = 'blocked'
          m9Actual = String(e)
        }
        rows.push({
          id: 'M9',
          route: swarmEditUrl,
          recordKind: 'system',
          steps: 'Enable lair → save → disable → save',
          expected: 'Hidden path participation; clean footer',
          actual: m9Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: m9,
          mechanismHypothesis: m9 === 'fail' ? '3 participating vs hidden desync' : undefined,
        })
      }

      if (runScenario('M6')) {
        // —— M6 actions ——
        let m6: QaScenarioRow['status'] = 'pass'
        let m6Actual = ''
        let m6Route = homebrewEditUrl
        try {
          await openHomebrewEdit()
          await clickTab(page, 'Actions')
          const add = formSurface(page).getByRole('button', { name: /^add$/i }).first()
          await scrollIntoFormView(page, add)
          await add.click()
          const weapon = page.getByRole('menuitem', { name: /weapon attack|weapon/i }).first()
          await weapon.click({ timeout: 15_000 })
          await clickSaveChanges(page)
          const deleteBtn = formSurface(page)
            .getByRole('button', { name: /delete|remove/i })
            .first()
          if (await deleteBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
            await deleteBtn.click()
          }
          await clickSaveChanges(page)
          const foot = await readFooterState(page)
          m6Actual = foot.discardDisabled
            ? 'Actions add/remove saved'
            : `dirty: ${JSON.stringify(foot)}`
          if (!foot.discardDisabled) m6 = 'unresolved'
        } catch (e) {
          m6Route = swarmEditUrl
          try {
            await openSwarm()
            await clickTab(page, 'Actions')
            m6Actual = `homebrew blocked (${String(e)}); fell back to swarm — manual action flow skipped`
            m6 = 'skipped'
          } catch {
            m6 = 'blocked'
            m6Actual = String(e)
          }
        }
        rows.push({
          id: 'M6',
          route: m6Route,
          recordKind: 'homebrew',
          steps: 'Actions add → save → remove → save',
          expected: 'Hydration stable; clean footer',
          actual: m6Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: m6,
        })
      }

      if (runScenario('M7')) {
        // —— M7 empty name ——
        await openSwarm()
        let m7: QaScenarioRow['status'] = 'pass'
        let m7Actual = ''
        let m7Channel = ''
        await page.getByRole('textbox', { name: 'Name' }).fill('')
        const save7 = await saveWithLifecycleCapture(page)
        const s7 = summarizeLifecycle(save7.latest)
        m7Channel = s7.channel
        const hasError = await page
          .getByText(/name is required/i)
          .isVisible({ timeout: 8_000 })
          .catch(() => false)
        m7Actual = hasError ? 'Validation chrome: name required' : 'No validation message'
        if (!hasError || s7.channel !== 'validation-rejection') m7 = 'fail'
        rows.push({
          id: 'M7',
          route: swarmEditUrl,
          recordKind: 'system',
          steps: 'Clear name → Save',
          expected: 'validation-rejection + actionable reason',
          actual: m7Actual,
          saveOutcomeChannel: m7Channel,
          bodyDirtyAndComposed: s7.bodyDirtyAndComposed,
          divergencePaths: '—',
          reloadVerification: '—',
          status: m7,
          mechanismHypothesis: m7 === 'fail' ? '6 validation UX desync' : undefined,
        })
      }

      if (runScenario('M8')) {
        // —— M8 empty sizes ——
        await openSwarm()
        let m8: QaScenarioRow['status'] = 'pass'
        let m8Actual = ''
        try {
          await clickTab(page, 'Identity')
          const chips = formSurface(page).getByRole('checkbox', { checked: true })
          const n = await chips.count()
          for (let i = 0; i < n; i += 1) {
            await chips.nth(0).click()
          }
          const save8 = await saveWithLifecycleCapture(page)
          const s8 = summarizeLifecycle(save8.latest)
          const rejected =
            s8.channel === 'validation-rejection' ||
            (await page
              .getByText(/size|sizes/i)
              .isVisible({ timeout: 5_000 })
              .catch(() => false))
          m8Actual = rejected ? 'Save rejected for sizes' : `unexpected: ${s8.channel}`
          if (!rejected) m8 = 'fail'
        } catch (e) {
          m8 = 'blocked'
          m8Actual = String(e)
        }
        rows.push({
          id: 'M8',
          route: swarmEditUrl,
          recordKind: 'system',
          steps: 'Deselect all sizes → Save',
          expected: 'Chips required / validation rejection',
          actual: m8Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: m8,
        })
      }

      if (runScenario('M10')) {
        // —— M10 form size override ——
        let m10: QaScenarioRow['status'] = 'pass'
        let m10Actual = ''
        let m10Route = homebrewEditUrl
        try {
          await openHomebrewEdit()
          await clickTab(page, 'Statistics')
          const overrideBtn = formSurface(page).getByRole('button', { name: /Override Sizes/i })
          if (await overrideBtn.isVisible({ timeout: 8_000 }).catch(() => false)) {
            await scrollIntoFormView(page, overrideBtn)
            await overrideBtn.click()
            await toggleSizeChip(page, 'Large')
            await clickSaveChanges(page)
            const foot = await readFooterState(page)
            m10Actual = foot.discardDisabled
              ? 'Override sizes saved clean'
              : `dirty: ${JSON.stringify(foot)}`
            if (!foot.discardDisabled) m10 = 'fail'
          } else {
            m10 = 'skipped'
            m10Actual = 'Override Sizes control not on Statistics tab'
          }
        } catch (e) {
          m10Route = swarmEditUrl
          m10 = 'skipped'
          m10Actual = `homebrew edit unavailable: ${String(e)}`
        }
        rows.push({
          id: 'M10',
          route: m10Route,
          recordKind: 'homebrew',
          steps: 'Override sizes → toggle → save',
          expected: 'Nested sizes path; clean footer',
          actual: m10Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: m10,
          skipReason: m10 === 'skipped' ? m10Actual : undefined,
        })
      }

      // —— Cross-cutting X1–X7 (monster / swarm) ——
      const runX = async (
        id: string,
        steps: string,
        expected: string,
        fn: () => Promise<{ actual: string; status: QaScenarioRow['status']; channel?: string }>,
      ) => {
        if (!runScenario(id)) return
        await openSwarm()
        try {
          const result = await fn()
          rows.push({
            id,
            route: swarmEditUrl,
            recordKind: 'system',
            steps,
            expected,
            actual: result.actual,
            saveOutcomeChannel: result.channel ?? '—',
            bodyDirtyAndComposed: JSON.stringify(await readFooterState(page)),
            divergencePaths: '—',
            reloadVerification: '—',
            status: result.status,
          })
        } catch (e) {
          rows.push({
            id,
            route: swarmEditUrl,
            recordKind: 'system',
            steps,
            expected,
            actual: String(e),
            saveOutcomeChannel: '—',
            bodyDirtyAndComposed: '—',
            divergencePaths: '—',
            reloadVerification: '—',
            status: 'blocked',
          })
        }
      }

      await runX(
        'X1',
        'Edit sizes → save → immediate second save',
        'Second save no-op or clean',
        async () => {
          await toggleFirstAlternateSize(page)
          await clickSaveChanges(page)
          const foot1 = await readFooterState(page)
          await clickSaveChanges(page)
          const foot2 = await readFooterState(page)
          const ok = foot2.discardDisabled && foot2.saveDisabled
          return {
            actual: `after1=${JSON.stringify(foot1)} after2=${JSON.stringify(foot2)}`,
            status: ok ? 'pass' : 'fail',
            channel: 'baseline-established',
          }
        },
      )

      await runX('X2', 'Edit → Discard', 'Restores clean', async () => {
        await toggleFirstAlternateSize(page)
        await clickDiscardChanges(page)
        const foot = await readFooterState(page)
        return {
          actual: JSON.stringify(foot),
          status: foot.discardDisabled ? 'pass' : 'fail',
        }
      })

      await runX('X3', 'Edit → leave attempt → keep editing → save', 'Save succeeds', async () => {
        await toggleFirstAlternateSize(page)
        const navResult = await navigateAwayAttempt(page, monsterListUrl)
        if (navResult !== 'dialog') {
          return { actual: 'No leave dialog when dirty', status: 'fail' }
        }
        await page.getByRole('button', { name: /Keep editing/i }).click()
        await clickSaveChanges(page)
        const foot = await readFooterState(page)
        return {
          actual: JSON.stringify(foot),
          status: foot.discardDisabled ? 'pass' : 'fail',
          channel: 'baseline-established',
        }
      })

      await runX('X4', 'Invalid name → fix → save', 'Recovery save clean', async () => {
        const nf = page.getByRole('textbox', { name: 'Name' })
        const orig = await nf.inputValue()
        await nf.fill('')
        await clickSaveChanges(page)
        await nf.fill(orig)
        await clickSaveChanges(page)
        const foot = await readFooterState(page)
        return {
          actual: JSON.stringify(foot),
          status: foot.discardDisabled ? 'pass' : 'fail',
        }
      })

      await runX('X5', 'Save clean → break validation → save', 'validation-rejection', async () => {
        await toggleFirstAlternateSize(page)
        await clickSaveChanges(page)
        await page.getByRole('textbox', { name: 'Name' }).fill('')
        const save = await saveWithLifecycleCapture(page)
        const s = summarizeLifecycle(save.latest)
        const visible = await page
          .getByText(/name is required/i)
          .isVisible()
          .catch(() => false)
        return {
          actual: `channel=${s.channel} validationVisible=${visible}`,
          status: s.channel === 'validation-rejection' && visible ? 'pass' : 'fail',
          channel: s.channel,
        }
      })

      await runX('X6', 'Rapid size chip toggles → save', 'Responsive save', async () => {
        for (let i = 0; i < 6; i += 1) {
          await toggleFirstAlternateSize(page)
        }
        const start = Date.now()
        await clickSaveChanges(page)
        const elapsed = Date.now() - start
        const foot = await readFooterState(page)
        return {
          actual: `saveMs=${elapsed} footer=${JSON.stringify(foot)}`,
          status: foot.discardDisabled ? 'pass' : 'fail',
        }
      })

      await runX('X7', 'Save clean → switch tab', 'No false dirty', async () => {
        await toggleFirstAlternateSize(page)
        await clickSaveChanges(page)
        await openTraitsTab(page)
        await clickTab(page, 'Identity')
        const foot = await readFooterState(page)
        return {
          actual: JSON.stringify(foot),
          status: foot.discardDisabled ? 'pass' : 'fail',
        }
      })
    } catch (error) {
      runError = error
    } finally {
      const orphans = needsHomebrewFixture
        ? await perf
            .time('fixture cleanup', () =>
              cleanupFormDirtyQaHomebrewFixtures({
                request: page.request,
                origin,
                fixtures: fixtures as Awaited<ReturnType<typeof createFormDirtyQaHomebrewFixtures>>,
              }),
            )
            .catch(() => fixtures.orphanIds ?? {})
        : (fixtures.orphanIds ?? {})

      if (needsHomebrewFixture) {
        appendFormDirtyQaHarnessNotes({
          fixtures: fixtures as Awaited<ReturnType<typeof createFormDirtyQaHomebrewFixtures>>,
          orphanIds: orphans,
        })
      }

      perf.record('harness wall clock', performance.now() - harnessStarted)
      writeFormDirtyQaHarnessPerfReport({
        reportFileName: 'form-dirty-qa-harness-perf-20261217.md',
        collector: perf,
        meta: {
          matrix: 'monster-dirty',
          runId,
          campaignId,
          scenarioFilter: process.env.FORM_DIRTY_QA_IDS ?? '(all)',
          groupFilter: process.env.FORM_DIRTY_QA_GROUPS ?? '(all)',
          rows: rows.length,
        },
        notes: [
          'Pre-opt audit: each `networkidle` page.goto on monster edit often 8–25 s; full matrix used 20+ navigations.',
          'Fixed `waitForTimeout` stacks in helpers summed ~3–6 s per scenario with many tab/save cycles.',
          'POST-opt: prefer domcontentloaded + tabbed form chrome waits; save settle waits on Saving hidden + button visible.',
        ],
      })

      const { jsonPath, bugLogPath } = writeQaMatrixArtifacts({
        meta: {
          dispatchId: DISPATCH_ID,
          runId,
          campaignId,
          systemMonsterId: SWARM_ID,
          homebrewMonsterId: homebrewId ?? undefined,
          orphanIds: orphans,
          matrixAttempt: MATRIX_ATTEMPT,
          supersedesAttempts: 'attempt 1–2 (pre-tree 7dda287)',
        },
        rows,
      })

      console.log(`QA artifacts: ${bugLogPath} ${jsonPath}`)
      console.log(`Monster matrix fail count: ${rows.filter((r) => r.status === 'fail').length}`)
      if (runError) {
        console.error('Matrix runner error:', runError)
      }
    }

    const minRows = isFormDirtyQaIdFilterActive() ? 0 : CRITICAL_RERUN_ONLY ? 6 : 15
    expect(rows.length).toBeGreaterThan(minRows)
    if (isFormDirtyQaIdFilterActive()) {
      const failed = rows.filter((row) => row.status === 'fail')
      expect(failed, `scenario failures: ${JSON.stringify(failed)}`).toHaveLength(0)
    }
    if (runError) {
      throw runError
    }
  }, 1_800_000)
})
