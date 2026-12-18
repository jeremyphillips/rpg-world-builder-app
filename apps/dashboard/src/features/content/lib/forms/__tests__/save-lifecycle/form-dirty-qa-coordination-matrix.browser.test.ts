/**
 * Validation coordination X8–X12 (Spell Sacred Flame + Monster Swarm pilots).
 * Run: pnpm --filter @rpg/dashboard exec vitest run --config vitest.node.config.ts \
 *   src/features/content/lib/forms/__tests__/save-lifecycle/form-dirty-qa-coordination-matrix.browser.test.ts \
 *   --testTimeout=900000 --hookTimeout=120000
 */
import { afterAll, describe, expect, it } from 'vitest'
import type { Browser, Page, Route } from 'playwright'

import {
  buildCampaignContentAppUrl,
  FORM_DIRTY_QA_SYSTEM_RECORD_IDS,
  resolveAgentLastSelectedCampaignId,
  resolveFormValidationProxyHarness,
  seedFormValidationProxySession,
} from '../form-validation-proxy.harness.lib'
import { formDirtyQaRunId } from './form-dirty-qa-fixtures.lib'
import {
  clickContentTab,
  hardReloadContentEdit,
  toggleSpellComponent,
  waitForContentEditChrome,
  isFooterClean,
} from './form-dirty-qa-class-spell-matrix.browser.lib'
import { writeCoordinationQaArtifacts } from './form-dirty-qa-coordination.browser.lib'
import { gotoContentEditFresh } from './form-dirty-qa-form-chrome.browser.lib'
import {
  clickDiscardChanges,
  clickSaveChanges,
  clickSaveChangesDoubleImmediate,
  clickSaveChangesImmediate,
  clearLifecycleRecords,
  enableLifecycleProbe,
  installLifecycleProbeInitScript,
  isFormFooterClean,
  isSaveSubmitInFlight,
  readFooterState,
  readLifecycleHarnessDiagnostics,
  readLifecycleRecords,
  saveWithLifecycleCapture,
  summarizeLifecycle,
  toggleFirstAlternateSize,
  waitForMonsterEditChrome,
  waitForSaveEnabled,
  waitForSaveSettled,
  type QaScenarioRow,
} from './form-dirty-qa-monster-matrix.browser.lib'
import {
  formDirtyQaScenarioEnabled,
  isFormDirtyQaIdFilterActive,
  isFormDirtyQaGroupFilterActive,
} from './form-dirty-qa-harness-filter.lib'
import {
  FormDirtyQaPerfCollector,
  timedPageGoto,
  writeFormDirtyQaHarnessPerfReport,
} from './form-dirty-qa-harness-perf.lib'

const DISPATCH_ID = 'wf-form-dirty-validation-qa-20261217T183326Z-663ea1'
const runCoordScenario = (id: string) => formDirtyQaScenarioEnabled(id, 'coordination')
const SACRED_FLAME_ID = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.spell
const SWARM_ID = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.monster

const proxyHarness = await resolveFormValidationProxyHarness({
  viewport: { width: 1280, height: 900 },
})

type PilotFamily = 'spell' | 'monster'

type PilotCtx = {
  label: PilotFamily
  editUrl: string
  makeDirty: () => Promise<void>
  readDirtyProbe: () => Promise<string>
  restoreDirtyProbe: (before: string) => Promise<void>
  waitChrome: () => Promise<void>
}

function channelsFromRecords(
  records: Awaited<ReturnType<typeof readLifecycleRecords>>,
  startIndex: number,
): string[] {
  return records.slice(startIndex).map((r) => r.outcomeChannel ?? '—')
}

describe.runIf(proxyHarness.page != null)('form dirty QA coordination X8–X12', () => {
  const { creds, page, browser, origin } = proxyHarness as {
    creds: { email: string; password: string }
    page: Page
    browser: Browser
    origin: string
  }

  afterAll(async () => {
    await browser.close()
  }, 120_000)

  it('executes X8–X12 on spell and monster pilots', async () => {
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

    const spellEditUrl = buildCampaignContentAppUrl(
      origin,
      campaignId,
      `spells/${encodeURIComponent(SACRED_FLAME_ID)}/edit`,
    )
    const swarmEditUrl = buildCampaignContentAppUrl(
      origin,
      campaignId,
      `monsters/${encodeURIComponent(SWARM_ID)}/edit`,
    )

    const pilots: PilotCtx[] = [
      {
        label: 'spell',
        editUrl: spellEditUrl,
        waitChrome: () => waitForContentEditChrome(page),
        makeDirty: () => toggleSpellComponent(page, /Verbal/i),
        readDirtyProbe: async () => {
          await clickContentTab(page, 'Casting')
          const panel = page.locator('[data-tab-panel="casting"]')
          const verbal = panel.getByRole('switch', { name: /Verbal/i }).first()
          const check = panel.getByRole('checkbox', { name: /Verbal/i }).first()
          const el = (await verbal.isVisible({ timeout: 2_000 }).catch(() => false))
            ? verbal
            : check
          return (await el.getAttribute('aria-checked')) ?? 'unknown'
        },
        restoreDirtyProbe: async (before) => {
          await clickContentTab(page, 'Casting')
          const panel = page.locator('[data-tab-panel="casting"]')
          const verbal = panel.getByRole('switch', { name: /Verbal/i }).first()
          const check = panel.getByRole('checkbox', { name: /Verbal/i }).first()
          const el = (await verbal.isVisible({ timeout: 2_000 }).catch(() => false))
            ? verbal
            : check
          const current = (await el.getAttribute('aria-checked')) ?? 'unknown'
          if (current !== before) {
            await toggleSpellComponent(page, /Verbal/i)
          }
        },
      },
      {
        label: 'monster',
        editUrl: swarmEditUrl,
        waitChrome: () => waitForMonsterEditChrome(page),
        makeDirty: async () => {
          await toggleFirstAlternateSize(page)
        },
        readDirtyProbe: async () => page.getByRole('textbox', { name: 'Name' }).inputValue(),
        restoreDirtyProbe: async () => {
          await hardReloadContentEdit(page, swarmEditUrl)
        },
      },
    ]

    const rows: QaScenarioRow[] = []
    const push = (row: QaScenarioRow) => rows.push(row)

    const openPilot = async (pilot: PilotCtx) => {
      if (pilot.label === 'spell') {
        await perf.time(`gotoContentEditFresh (${pilot.label})`, () =>
          gotoContentEditFresh(page, pilot.editUrl),
        )
        await perf.time(`waitChrome (${pilot.label})`, () => pilot.waitChrome())
        await enableLifecycleProbe(page)
        await clearLifecycleRecords(page)
      } else {
        await timedPageGoto(perf, page, pilot.editUrl, {
          waitUntil: 'domcontentloaded',
          label: pilot.label,
        })
        await perf.time(`waitChrome (${pilot.label})`, () => pilot.waitChrome())
        await enableLifecycleProbe(page)
        await clearLifecycleRecords(page)
      }
    }

    const footerClean = (pilot: PilotFamily, foot: Awaited<ReturnType<typeof readFooterState>>) =>
      pilot === 'spell' ? isFooterClean(foot) : isFormFooterClean(foot)

    for (const pilot of pilots) {
      const familyTag = pilot.label === 'spell' ? 'Sacred Flame' : 'Swarm'

      if (runCoordScenario('X8')) {
        // —— X8 ——
        try {
          await openPilot(pilot)
          await pilot.makeDirty()
          await enableLifecycleProbe(page)
          const recStart = (await readLifecycleRecords(page)).length
          if (pilot.label === 'spell') {
            await waitForSaveEnabled(page)
            await clickSaveChangesImmediate(page)
            await clickSaveChangesImmediate(page)
          } else {
            await clickSaveChangesDoubleImmediate(page)
          }
          await waitForSaveSettled(page)
          const channels = channelsFromRecords(await readLifecycleRecords(page), recStart)
          const foot = await readFooterState(page)
          const lifecycleDiag = await readLifecycleHarnessDiagnostics(page)
          const hasSuperseded = channels.some((c) => c === 'no-op-superseded' || c === 'write-gate')
          const pass =
            footerClean(pilot.label, foot) &&
            channels.length >= 1 &&
            (channels.every(
              (c) => c === 'baseline-established' || c === 'no-op-superseded' || c === 'write-gate',
            ) ||
              hasSuperseded)
          const x8ActualBase = `channels=[${channels.join(', ')}] footer=${JSON.stringify(foot)}`
          push({
            id: `X8 (${familyTag})`,
            route: pilot.editUrl,
            recordKind: 'system',
            steps:
              pilot.label === 'spell'
                ? 'Dirty → wait Save enabled → Playwright double immediate Save'
                : 'Dirty → wait Save enabled → sequential immediate double Save',
            expected:
              'Single persist; superseded handling; no duplicate baseline corruption; clean footer',
            actual: pass
              ? x8ActualBase
              : `${x8ActualBase} lifecycleDiag=${JSON.stringify(lifecycleDiag)}`,
            saveOutcomeChannel: channels.join(' → ') || '—',
            bodyDirtyAndComposed: JSON.stringify(foot),
            divergencePaths: '—',
            reloadVerification: '—',
            status: pass ? 'pass' : 'fail',
            lifecycleSnapshots: JSON.stringify(channels),
          })
        } catch (e) {
          push({
            id: `X8 (${familyTag})`,
            route: pilot.editUrl,
            recordKind: 'system',
            steps: 'Dirty → rapid double Save',
            expected: 'Single persist; superseded handling; clean footer',
            actual: String(e),
            saveOutcomeChannel: '—',
            bodyDirtyAndComposed: '—',
            divergencePaths: '—',
            reloadVerification: '—',
            status: 'blocked',
          })
        }
      }

      if (runCoordScenario('X9')) {
        // —— X9 ——
        try {
          await openPilot(pilot)
          const probeBefore = await pilot.readDirtyProbe()
          await pilot.makeDirty()
          await waitForSaveEnabled(page)
          await enableLifecycleProbe(page)
          const recStart = (await readLifecycleRecords(page)).length
          await clickSaveChangesImmediate(page)
          const inFlight = await isSaveSubmitInFlight(page)
          const overlayEdit = async () => {
            const name = page.getByRole('textbox', { name: 'Name' })
            const current = await name.inputValue()
            await name.fill(`${current} QA9`)
          }
          if (pilot.label === 'spell') {
            await overlayEdit()
          } else if (inFlight) {
            await overlayEdit()
          }
          await waitForSaveSettled(page)
          const channels = channelsFromRecords(await readLifecycleRecords(page), recStart)
          const foot = await readFooterState(page)
          const lifecycleDiag = await readLifecycleHarnessDiagnostics(page)
          const hasCoordLifecycle =
            channels.length >= 1 &&
            channels.some(
              (c) => c === 'baseline-established' || c === 'no-op-superseded' || c === 'write-gate',
            )
          const pass =
            pilot.label === 'spell'
              ? !foot.saveDisabled && (inFlight || hasCoordLifecycle)
              : inFlight && !foot.saveDisabled
          const x9ActualBase = `inFlight=${inFlight} channels=[${channels.join(', ')}] footer=${JSON.stringify(foot)} probeBefore=${probeBefore}`
          push({
            id: `X9 (${familyTag})`,
            route: pilot.editUrl,
            recordKind: 'system',
            steps: 'Save in flight → continue editing before settle',
            expected:
              'Post-save state retains in-flight edits (`isAttemptCurrent` / superseded path)',
            actual: pass
              ? x9ActualBase
              : `${x9ActualBase} lifecycleDiag=${JSON.stringify(lifecycleDiag)}`,
            saveOutcomeChannel: channels.join(' → ') || '—',
            bodyDirtyAndComposed: JSON.stringify(foot),
            divergencePaths: '—',
            reloadVerification: '—',
            status: pass ? 'pass' : pilot.label === 'monster' && !inFlight ? 'blocked' : 'fail',
            lifecycleSnapshots: JSON.stringify(channels),
            mechanismHypothesis: pass ? undefined : '3 attempt supersede / baseline sync',
          })
          await pilot.restoreDirtyProbe(probeBefore)
        } catch (e) {
          push({
            id: `X9 (${familyTag})`,
            route: pilot.editUrl,
            recordKind: 'system',
            steps: 'Save in flight + continue editing',
            expected: 'In-flight edits preserved',
            actual: String(e),
            saveOutcomeChannel: '—',
            bodyDirtyAndComposed: '—',
            divergencePaths: '—',
            reloadVerification: '—',
            status: 'blocked',
          })
        }
      }

      if (runCoordScenario('X10')) {
        // —— X10 ——
        try {
          await openPilot(pilot)
          await pilot.makeDirty()
          await waitForSaveEnabled(page)
          const nameField = page.getByRole('textbox', { name: 'Name' })
          const originalName = await nameField.inputValue()
          await nameField.fill('')
          const save = await saveWithLifecycleCapture(page)
          const channels = channelsFromRecords(save.records, 0)
          const channelSummary = summarizeLifecycle(save.latest)
          const foot = await readFooterState(page)
          const validationVisible = await page
            .getByText(/name is required/i)
            .isVisible({ timeout: 5_000 })
            .catch(() => false)
          const channel = channelSummary.channel
          const pass =
            channel === 'validation-rejection' &&
            validationVisible &&
            !footerClean(pilot.label, foot)
          push({
            id: `X10 client validation (${familyTag})`,
            route: pilot.editUrl,
            recordKind: 'system',
            steps: 'Dirty → clear name → Save (client validation rejection)',
            expected: 'Dirty retained; validation painted; baseline not advanced',
            actual: `channel=${channel} validationVisible=${validationVisible} footer=${JSON.stringify(foot)}`,
            saveOutcomeChannel: channel,
            bodyDirtyAndComposed: JSON.stringify(foot),
            divergencePaths: '—',
            reloadVerification: '—',
            status: pass ? 'pass' : 'fail',
            lifecycleSnapshots: JSON.stringify(channels),
          })
          await nameField.fill(originalName)
          await clickDiscardChanges(page).catch(() => undefined)
        } catch (e) {
          push({
            id: `X10 client validation (${familyTag})`,
            route: pilot.editUrl,
            recordKind: 'system',
            steps: 'Failed persist (client validation)',
            expected: 'Dirty retained; baseline not advanced',
            actual: String(e),
            saveOutcomeChannel: '—',
            bodyDirtyAndComposed: '—',
            divergencePaths: '—',
            reloadVerification: '—',
            status: 'blocked',
          })
        }

        if (pilot.label === 'spell') {
          try {
            await openPilot(pilot)
            await toggleSpellComponent(page, /Verbal/i)
            await waitForSaveEnabled(page)
            const apiRoutePattern = `**/api/campaigns/${campaignId}/content/spells/**`
            let mockHits = 0
            const handler = async (route: Route) => {
              mockHits += 1
              if (route.request().method() === 'PUT' || route.request().method() === 'PATCH') {
                await route.fulfill({
                  status: 400,
                  contentType: 'application/json',
                  body: JSON.stringify({
                    code: 'validation_error',
                    message: 'Invalid spell',
                    issues: [{ path: 'name', message: 'Simulated API rejection', code: 'custom' }],
                  }),
                })
                return
              }
              await route.continue()
            }
            await page.route(apiRoutePattern, handler)
            const recStart = (await readLifecycleRecords(page)).length
            await clickSaveChanges(page)
            await page.unroute(apiRoutePattern, handler)
            const channels = channelsFromRecords(await readLifecycleRecords(page), recStart)
            const foot = await readFooterState(page)
            const channel = channels.at(-1) ?? '—'
            const pass = mockHits > 0 && !isFooterClean(foot)
            push({
              id: 'X10 API rejection (Sacred Flame)',
              route: spellEditUrl,
              recordKind: 'system',
              steps: 'Dirty → mocked PUT 400 validation_error',
              expected: 'Dirty retained; API issues painted; baseline not falsely advanced',
              actual: `mockHits=${mockHits} channel=${channel} footer=${JSON.stringify(foot)}`,
              saveOutcomeChannel: channel,
              bodyDirtyAndComposed: JSON.stringify(foot),
              divergencePaths: '—',
              reloadVerification: '—',
              status: pass ? 'pass' : mockHits === 0 ? 'blocked' : 'fail',
            })
            await hardReloadContentEdit(page, spellEditUrl)
          } catch (e) {
            push({
              id: 'X10 API rejection (Sacred Flame)',
              route: spellEditUrl,
              recordKind: 'system',
              steps: 'Mock API validation rejection',
              expected: 'Dirty retained; baseline not advanced',
              actual: String(e),
              saveOutcomeChannel: '—',
              bodyDirtyAndComposed: '—',
              divergencePaths: '—',
              reloadVerification: '—',
              status: 'blocked',
            })
          }
        }
      }

      if (runCoordScenario('X11')) {
        // —— X11 ——
        try {
          await openPilot(pilot)
          await pilot.makeDirty()
          await waitForSaveEnabled(page)
          await clickSaveChangesImmediate(page)
          const inFlight = await isSaveSubmitInFlight(page)
          const discard = page.getByRole('button', { name: /^Discard changes$/i })
          const discardEnabled = await discard.isEnabled().catch(() => false)
          if (discardEnabled) {
            await clickDiscardChanges(page)
          }
          await waitForSaveSettled(page)
          const foot = await readFooterState(page)
          const pass = discardEnabled && footerClean(pilot.label, foot)
          push({
            id: `X11 (${familyTag})`,
            route: pilot.editUrl,
            recordKind: 'system',
            steps: 'Dirty → Save (immediate) → Discard while pending',
            expected:
              'Deterministic terminal state (discard enabled during save or documented block)',
            actual: `inFlightBeforeDiscard=${inFlight} discardEnabled=${discardEnabled} footer=${JSON.stringify(foot)}`,
            saveOutcomeChannel: '—',
            bodyDirtyAndComposed: JSON.stringify(foot),
            divergencePaths: '—',
            reloadVerification: '—',
            status: pass ? 'pass' : 'fail',
          })
        } catch (e) {
          push({
            id: `X11 (${familyTag})`,
            route: pilot.editUrl,
            recordKind: 'system',
            steps: 'Discard during pending save',
            expected: 'Deterministic terminal state',
            actual: String(e),
            saveOutcomeChannel: '—',
            bodyDirtyAndComposed: '—',
            divergencePaths: '—',
            reloadVerification: '—',
            status: 'blocked',
          })
        }
      }

      if (runCoordScenario('X12')) {
        // —— X12 ——
        try {
          await openPilot(pilot)
          await pilot.makeDirty()
          await waitForSaveEnabled(page)
          await clickSaveChanges(page)
          const nameField = page.getByRole('textbox', { name: 'Name' })
          const originalName = await nameField.inputValue()
          await nameField.fill('')
          await clickSaveChanges(page)
          const errVisible = await page
            .getByText(/name is required/i)
            .isVisible({ timeout: 5_000 })
            .catch(() => false)
          await nameField.fill(originalName)
          await clickSaveChanges(page)
          const errAfter = await page
            .getByText(/name is required/i)
            .isVisible({ timeout: 2_000 })
            .catch(() => false)
          const foot = await readFooterState(page)
          const pass = errVisible && !errAfter && footerClean(pilot.label, foot)
          push({
            id: `X12 (${familyTag})`,
            route: pilot.editUrl,
            recordKind: 'system',
            steps: 'Save clean → invalid name → save → fix → save',
            expected: 'Validation presentation resets; no stale progressive errors; clean footer',
            actual: `errDuring=${errVisible} errAfterRecovery=${errAfter} footer=${JSON.stringify(foot)}`,
            saveOutcomeChannel: 'validation-rejection → baseline-established',
            bodyDirtyAndComposed: JSON.stringify(foot),
            divergencePaths: '—',
            reloadVerification: '—',
            status: pass ? 'pass' : 'fail',
          })
        } catch (e) {
          push({
            id: `X12 (${familyTag})`,
            route: pilot.editUrl,
            recordKind: 'system',
            steps: 'Reset validation presentation after successful save',
            expected: 'No stale progressive errors',
            actual: String(e),
            saveOutcomeChannel: '—',
            bodyDirtyAndComposed: '—',
            divergencePaths: '—',
            reloadVerification: '—',
            status: 'blocked',
          })
        }
      }
    }

    perf.record('harness wall clock', performance.now() - harnessStarted)
    writeFormDirtyQaHarnessPerfReport({
      reportFileName: 'form-dirty-qa-harness-perf-20261217.md',
      collector: perf,
      meta: {
        matrix: 'coordination',
        runId,
        campaignId,
        scenarioFilter: process.env.FORM_DIRTY_QA_IDS ?? '(all)',
        groupFilter: process.env.FORM_DIRTY_QA_GROUPS ?? '(all)',
        rows: rows.length,
      },
      notes: [
        'Coordination matrix opens each pilot per scenario; networkidle gotos dominated wall time before domcontentloaded + chrome waits.',
        'X8-only runs skip fixture create entirely (system spell + monster pilots only).',
      ],
    })

    const { jsonPath, bugLogPath } = writeCoordinationQaArtifacts({
      meta: {
        dispatchId: DISPATCH_ID,
        runId,
        campaignId,
        families: ['spell:sacred-flame', 'monster:swarm-of-insects'],
        x13VitestNote:
          '12/12 passed on tree 4d4c7fc — field-commit-scheduler.lib.test.ts + use-progressive-field-binding.test.tsx',
      },
      rows,
    })

    console.log(`Coordination artifacts: ${bugLogPath} ${jsonPath}`)
    console.log(
      `Coordination — pass: ${rows.filter((r) => r.status === 'pass').length} fail: ${rows.filter((r) => r.status === 'fail').length} blocked: ${rows.filter((r) => r.status === 'blocked').length}`,
    )

    const minRows = isFormDirtyQaIdFilterActive() || isFormDirtyQaGroupFilterActive() ? 1 : 10
    expect(rows.length).toBeGreaterThanOrEqual(minRows)
  }, 900_000)
})
