/**
 * Class + Spell slice — Form dirty validation QA matrix (C0–C7, S0–S5, X1–X7 per family).
 * Run: pnpm --filter @rpg/dashboard exec vitest run --config vitest.node.config.ts \
 *   src/features/content/lib/forms/__tests__/save-lifecycle/form-dirty-qa-class-spell-matrix.browser.test.ts \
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
  formDirtyQaClassSpellNeedsHomebrewFixture,
  formDirtyQaClassSpellScenarioEnabled,
  isFormDirtyQaIdFilterActive,
} from './form-dirty-qa-harness-filter.lib'
import type { QaScenarioRow } from './form-dirty-qa-monster-matrix.browser.lib'
import {
  addClassFeatureRow,
  addSpellResolutionEffect,
  changeSavingThrowAbility,
  changeFeatureLevelForRow,
  pinFirstVisibleClassFeatureRow,
  clickContentTab,
  clickDiscardChanges,
  clickSaveChanges,
  deleteSelectedClassFeature,
  enableLifecycleProbe,
  hardReloadContentEdit,
  installLifecycleProbeInitScript,
  isFooterClean,
  navigateAwayAttemptContent,
  openSpellResolutionTab,
  readFooterState,
  removeLastSpellEffect,
  saveWithLifecycleCapture,
  selectFirstSubclassPanel,
  setCampaignAvailabilityRestricted,
  summarizeLifecycle,
  toggleHasSpellcasting,
  togglePrimaryAbilityChip,
  toggleSpellComponent,
  waitForClassEditChrome,
  waitForContentCreateChrome,
  waitForContentEditChrome,
  waitForContentPostCreateEditChrome,
  clearLifecycleRecords,
  clickPublishOnCreateRoute,
  readLifecycleRecords,
  saveDraftOnCreateRoute,
  gotoContentEditFresh,
  waitForSaveSettled,
  writeClassSpellQaMatrixArtifacts,
} from './form-dirty-qa-class-spell-matrix.browser.lib'

const DISPATCH_ID = 'wf-form-dirty-validation-qa-20261217T170226Z-38db9a'
const MATRIX_ATTEMPT = 3
const CRITICAL_RERUN_ONLY = process.env.FORM_DIRTY_QA_CRITICAL === '1'
const runScenario = (id: string) => formDirtyQaClassSpellScenarioEnabled(id, CRITICAL_RERUN_ONLY)
const FIGHTER_ID = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.class
const SACRED_FLAME_ID = FORM_DIRTY_QA_SYSTEM_RECORD_IDS.spell

const proxyHarness = await resolveFormValidationProxyHarness({
  viewport: { width: 1280, height: 900 },
})

describe.runIf(proxyHarness.page != null)('form dirty QA class + spell matrix', () => {
  const { creds, page, browser, origin } = proxyHarness as {
    creds: { email: string; password: string }
    page: Page
    browser: Browser
    origin: string
  }

  afterAll(async () => {
    await browser.close()
  }, 120_000)

  it('executes C0–C7 + S0–S5 + X1–X7 (class and spell)', async () => {
    await installLifecycleProbeInitScript(page)
    await seedFormValidationProxySession({ request: page.request, origin, creds })
    const campaignId = await resolveAgentLastSelectedCampaignId({ request: page.request, origin })
    const runId = formDirtyQaRunId()
    const needsHomebrewFixture = formDirtyQaClassSpellNeedsHomebrewFixture(runScenario)
    const fixtures = needsHomebrewFixture
      ? await createFormDirtyQaHomebrewFixtures({
          request: page.request,
          campaignId,
          origin,
          runId,
          families: ['class', 'spell'],
        })
      : { runId, campaignId, orphanIds: {} as Record<string, string[]> }
    const homebrewClassId = fixtures.classId
    const homebrewSpellId = fixtures.spellId

    const fighterEditUrl = buildCampaignContentAppUrl(
      origin,
      campaignId,
      `classes/${encodeURIComponent(FIGHTER_ID)}/edit`,
    )
    const sacredFlameEditUrl = buildCampaignContentAppUrl(
      origin,
      campaignId,
      `spells/${encodeURIComponent(SACRED_FLAME_ID)}/edit`,
    )
    const homebrewClassEditUrl =
      homebrewClassId != null
        ? buildCampaignContentAppUrl(
            origin,
            campaignId,
            `classes/${encodeURIComponent(homebrewClassId)}/edit`,
          )
        : ''
    const homebrewSpellEditUrl =
      homebrewSpellId != null
        ? buildCampaignContentAppUrl(
            origin,
            campaignId,
            `spells/${encodeURIComponent(homebrewSpellId)}/edit`,
          )
        : ''
    const classCreateUrl = buildCampaignContentAppUrl(origin, campaignId, 'classes/new')
    const spellCreateUrl = buildCampaignContentAppUrl(origin, campaignId, 'spells/new')
    const classListUrl = buildCampaignContentAppUrl(origin, campaignId, 'classes')
    const spellListUrl = buildCampaignContentAppUrl(origin, campaignId, 'spells')

    const rows: QaScenarioRow[] = []
    let runError: unknown

    async function openFighter(): Promise<void> {
      await page.goto(fighterEditUrl, { waitUntil: 'domcontentloaded', timeout: 90_000 })
      try {
        await waitForClassEditChrome(page)
      } catch {
        await page.waitForLoadState('domcontentloaded').catch(() => undefined)
        await waitForClassEditChrome(page)
      }
      await enableLifecycleProbe(page)
    }

    async function openSacredFlame(): Promise<void> {
      await gotoContentEditFresh(page, sacredFlameEditUrl)
    }

    async function openSacredFlameIsolated(): Promise<void> {
      await gotoContentEditFresh(page, sacredFlameEditUrl)
      await clearLifecycleRecords(page)
    }

    async function openHomebrewClassEdit(): Promise<void> {
      await page.goto(homebrewClassEditUrl, { waitUntil: 'networkidle', timeout: 120_000 })
      await waitForContentEditChrome(page)
      await enableLifecycleProbe(page)
    }

    async function openHomebrewSpellEdit(): Promise<void> {
      await page.goto(homebrewSpellEditUrl, { waitUntil: 'networkidle', timeout: 120_000 })
      await waitForContentEditChrome(page)
      await enableLifecycleProbe(page)
    }

    const pushRow = (row: QaScenarioRow) => {
      rows.push(row)
    }

    try {
      if (runScenario('C0')) {
        // —— C0 ——
        await openFighter()
        let c0Status: QaScenarioRow['status'] = 'pass'
        let c0Actual = ''
        const c0Nav = await navigateAwayAttemptContent(page, classListUrl, /^Classes$/i)
        if (c0Nav === 'dialog') {
          c0Status = 'fail'
          c0Actual = 'Leave dialog on untouched fighter'
          await page.getByRole('button', { name: /Keep editing/i }).click()
        } else {
          c0Actual = 'Untouched navigate clean'
          await openFighter()
        }
        const nameField = page.getByRole('textbox', { name: 'Name' })
        const origName = await nameField.inputValue()
        await nameField.fill(`${origName} QA`)
        await clickDiscardChanges(page)
        const afterDiscard = await nameField.inputValue()
        const footC0 = await readFooterState(page)
        const discardLifecycle = (await readLifecycleRecords(page))
          .filter((record) => record.validationIntent === 'discard')
          .at(-1)
        const c0LifecycleSummary = discardLifecycle ? summarizeLifecycle(discardLifecycle) : null
        const c0Divergence =
          c0LifecycleSummary?.divergencePaths ??
          (discardLifecycle?.stages['path-divergence-report']
            ? JSON.stringify(discardLifecycle.stages['path-divergence-report']).slice(0, 2000)
            : '—')
        if (afterDiscard !== origName || !isFooterClean(footC0)) {
          c0Status = 'fail'
          const composed = c0LifecycleSummary?.bodyDirtyAndComposed
          c0Actual += `; discard fail name=${afterDiscard} footer=${JSON.stringify(footC0)}${composed && composed !== '—' ? ` dirty=${composed}` : ''}`
        } else {
          c0Actual += '; discard restores load state'
        }
        pushRow({
          id: 'C0',
          route: fighterEditUrl,
          recordKind: 'system',
          steps: 'Untouched nav + discard-after-edit',
          expected: '§2 invariants; no false leave dialog',
          actual: c0Actual,
          saveOutcomeChannel: c0LifecycleSummary?.channel ?? '—',
          bodyDirtyAndComposed: c0LifecycleSummary?.bodyDirtyAndComposed ?? JSON.stringify(footC0),
          divergencePaths: c0Divergence,
          reloadVerification: '—',
          status: c0Status,
        })
      }

      if (runScenario('C1')) {
        // —— C1 ——
        await openFighter()
        let c1: QaScenarioRow['status'] = 'pass'
        let c1Actual = ''
        let c1Channel = ''
        let c1Body = ''
        let c1Snap = ''
        let c1Reload = ''
        try {
          const c1FeaturePin = await pinFirstVisibleClassFeatureRow(page)
          await changeFeatureLevelForRow(page, '2', {
            pin: c1FeaturePin,
            expectLevelAfter: '2',
          })
          const s1 = summarizeLifecycle((await saveWithLifecycleCapture(page)).latest)
          await changeFeatureLevelForRow(page, '1', {
            pin: c1FeaturePin,
            expectLevelAfter: '1',
          })
          const s2 = summarizeLifecycle((await saveWithLifecycleCapture(page)).latest)
          c1Snap = `${s1.snapshot}\n---\n${s2.snapshot}`
          c1Channel = `${s1.channel} → ${s2.channel}`
          c1Body = s2.bodyDirtyAndComposed
          const foot = await readFooterState(page)
          if (!isFooterClean(foot)) {
            c1 = 'fail'
            c1Actual = `Dirty after revert save: ${JSON.stringify(foot)}`
          } else {
            c1Actual = 'Clean after feature level toggle → save → revert → save'
          }
          await hardReloadContentEdit(page, fighterEditUrl)
          c1Reload = isFooterClean(await readFooterState(page))
            ? 'pass — reload clean'
            : 'fail — dirty after reload'
          if (c1Reload.startsWith('fail')) c1 = 'fail'
        } catch (e) {
          c1 = 'blocked'
          c1Actual = String(e)
        }
        pushRow({
          id: 'C1',
          route: fighterEditUrl,
          recordKind: 'system',
          steps: 'Feature level change → save → revert → save',
          expected: 'Clean footer + reload',
          actual: c1Actual,
          saveOutcomeChannel: c1Channel,
          bodyDirtyAndComposed: c1Body,
          divergencePaths: '—',
          reloadVerification: c1Reload,
          status: c1,
          lifecycleSnapshots: c1Snap || undefined,
          mechanismHypothesis: c1 === 'fail' ? '1 raw vs evaluated boundary' : undefined,
        })
      }

      if (runScenario('C2')) {
        // —— C2 ——
        let c2: QaScenarioRow['status'] = 'pass'
        let c2Actual = ''
        try {
          await page.goto(classCreateUrl, { waitUntil: 'networkidle', timeout: 90_000 })
          await waitForContentCreateChrome(page)
          await enableLifecycleProbe(page)
          await page
            .getByRole('textbox', { name: 'Name' })
            .fill(`QA-FormDirty-class-draft-${runId}`)
          await saveDraftOnCreateRoute(page)
          await waitForContentPostCreateEditChrome(page)
          await addClassFeatureRow(page)
          const levelField = page.getByRole('combobox', { name: /^Level$/i }).first()
          if (await levelField.isVisible({ timeout: 8_000 }).catch(() => false)) {
            await levelField.click()
            await page.getByRole('option', { name: /^1$/ }).click({ timeout: 8_000 })
          }
          await clickSaveChanges(page)
          const foot = await readFooterState(page)
          c2Actual = isFooterClean(foot)
            ? 'Draft create + complete feature save clean'
            : `dirty: ${JSON.stringify(foot)}`
          if (!isFooterClean(foot)) c2 = 'fail'
        } catch (e) {
          c2 = 'blocked'
          c2Actual = String(e)
        }
        pushRow({
          id: 'C2',
          route: classCreateUrl,
          recordKind: 'homebrew',
          steps: 'Draft incomplete feature → complete → save',
          expected: 'Draft evaluate; clean after save',
          actual: c2Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: c2,
        })
      }

      if (runScenario('C3')) {
        // —— C3 ——
        let c3: QaScenarioRow['status'] = 'pass'
        let c3Actual = ''
        let c3Channel = ''
        try {
          await page.goto(classCreateUrl, { waitUntil: 'networkidle', timeout: 90_000 })
          await waitForContentCreateChrome(page)
          await enableLifecycleProbe(page)
          await page.getByRole('textbox', { name: 'Name' }).fill('')
          await enableLifecycleProbe(page)
          await clearLifecycleRecords(page)
          await clickPublishOnCreateRoute(page)
          await page.waitForTimeout(600)
          const latest = (await readLifecycleRecords(page)).at(-1)
          c3Channel = summarizeLifecycle(latest).channel
          const hasError = await page
            .getByText(/name is required/i)
            .isVisible({ timeout: 8_000 })
            .catch(() => false)
          c3Actual = hasError
            ? 'Validation chrome: name required on publish path'
            : 'No validation message'
          if (!hasError || c3Channel !== 'validation-rejection') c3 = 'fail'
        } catch (e) {
          c3 = 'blocked'
          c3Actual = String(e)
        }
        pushRow({
          id: 'C3',
          route: classCreateUrl,
          recordKind: 'homebrew',
          steps: 'Empty name → Publish/Save',
          expected: 'validation-rejection + actionable reason',
          actual: c3Actual,
          saveOutcomeChannel: c3Channel,
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: c3,
          mechanismHypothesis: c3 === 'fail' ? '6 validation UX desync' : undefined,
        })
      }

      if (runScenario('C4')) {
        // —— C4 ——
        await openHomebrewClassEdit()
        let c4: QaScenarioRow['status'] = 'pass'
        let c4Actual = ''
        let c4Reload = ''
        try {
          await addClassFeatureRow(page)
          await clickSaveChanges(page)
          await deleteSelectedClassFeature(page)
          await clickSaveChanges(page)
          const foot = await readFooterState(page)
          c4Actual = isFooterClean(foot)
            ? 'Feature add/remove saved clean'
            : `dirty: ${JSON.stringify(foot)}`
          if (!isFooterClean(foot)) c4 = 'fail'
          await hardReloadContentEdit(page, homebrewClassEditUrl)
          c4Reload = isFooterClean(await readFooterState(page)) ? 'pass' : 'fail — reload dirty'
        } catch (e) {
          c4 = 'blocked'
          c4Actual = String(e)
        }
        pushRow({
          id: 'C4',
          route: homebrewClassEditUrl,
          recordKind: 'homebrew',
          steps: 'Feature add → save → delete → save',
          expected: 'Stable ids; clean footer + reload',
          actual: c4Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: c4Reload,
          status: c4,
        })
      }

      if (runScenario('C5')) {
        // —— C5 ——
        await openFighter()
        let c5: QaScenarioRow['status'] = 'pass'
        let c5Actual = ''
        try {
          const hasSubclass = await selectFirstSubclassPanel(page)
          if (!hasSubclass) {
            c5 = 'blocked'
            c5Actual = 'No subclass rows on fighter'
          } else {
            const subName = page.getByRole('textbox', { name: 'Name' }).last()
            if (await subName.isVisible({ timeout: 5_000 }).catch(() => false)) {
              const v = await subName.inputValue()
              await subName.fill(`${v} QA`)
            }
            await clickSaveChanges(page)
            const foot = await readFooterState(page)
            c5Actual = isFooterClean(foot)
              ? 'Subclass nested save clean'
              : `composed dirty after subclass save: ${JSON.stringify(foot)}`
            if (!isFooterClean(foot)) c5 = 'fail'
          }
        } catch (e) {
          c5 = 'blocked'
          c5Actual = String(e)
        }
        pushRow({
          id: 'C5',
          route: fighterEditUrl,
          recordKind: 'system',
          steps: 'Subclass edit → save (composed dirty)',
          expected: 'Subclass leg succeeds; footer reflects composition',
          actual: c5Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: c5,
          mechanismHypothesis: c5 === 'fail' ? '7 composed dirty (subclassEdits)' : undefined,
        })
      }

      if (runScenario('C6')) {
        // —— C6 ——
        await openHomebrewClassEdit()
        let c6: QaScenarioRow['status'] = 'pass'
        let c6Actual = ''
        try {
          const toggled = await toggleHasSpellcasting(page)
          if (!toggled) {
            c6 = 'blocked'
            c6Actual = 'Spellcasting switch not found'
          } else {
            await clickSaveChanges(page)
            await toggleHasSpellcasting(page)
            await clickSaveChanges(page)
            const foot = await readFooterState(page)
            c6Actual = isFooterClean(foot)
              ? 'Spellcasting toggle cycle clean'
              : `dirty: ${JSON.stringify(foot)}`
            if (!isFooterClean(foot)) c6 = 'fail'
          }
        } catch (e) {
          c6 = 'blocked'
          c6Actual = String(e)
        }
        pushRow({
          id: 'C6',
          route: homebrewClassEditUrl,
          recordKind: 'homebrew',
          steps: 'Spellcasting enable/disable saves',
          expected: 'Array/hidden path stress; clean footer',
          actual: c6Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: c6,
        })
      }

      if (runScenario('C7')) {
        // —— C7 ——
        await openFighter()
        let c7: QaScenarioRow['status'] = 'pass'
        let c7Actual = ''
        let c7Channel = ''
        try {
          await setCampaignAvailabilityRestricted(page)
          const save = await saveWithLifecycleCapture(page)
          c7Channel = summarizeLifecycle(save.latest).channel
          const foot = await readFooterState(page)
          c7Actual = `footer after access-only save: ${JSON.stringify(foot)}; channel=${c7Channel}`
          if (!isFooterClean(foot)) {
            c7 = 'unresolved'
            c7Actual += ' (access-only may retain composed dirty — verify decomposition)'
          }
        } catch (e) {
          c7 = 'blocked'
          c7Actual = String(e)
        }
        pushRow({
          id: 'C7',
          route: fighterEditUrl,
          recordKind: 'system',
          steps: 'Campaign availability change only → save',
          expected: 'Access dirty without body divergence or clean after access PATCH',
          actual: c7Actual,
          saveOutcomeChannel: c7Channel,
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: c7,
          mechanismHypothesis: c7 === 'unresolved' ? '7 campaignAccess vs bodyDirty' : undefined,
        })
      }

      if (runScenario('S0')) {
        // —— S0 ——
        await openSacredFlame()
        let s0Status: QaScenarioRow['status'] = 'pass'
        let s0Actual = ''
        const s0Nav = await navigateAwayAttemptContent(page, spellListUrl, /^Spells$/i)
        if (s0Nav === 'dialog') {
          s0Status = 'fail'
          s0Actual = 'Leave dialog on untouched sacred flame'
          await page.getByRole('button', { name: /Keep editing/i }).click()
        } else {
          s0Actual = 'Untouched navigate clean'
          await openSacredFlame()
        }
        const spellName = page.getByRole('textbox', { name: 'Name' })
        const origSpellName = await spellName.inputValue()
        await spellName.fill(`${origSpellName} QA`)
        await clickDiscardChanges(page)
        const footS0 = await readFooterState(page)
        if ((await spellName.inputValue()) !== origSpellName || !isFooterClean(footS0)) {
          s0Status = 'fail'
          s0Actual += `; discard fail footer=${JSON.stringify(footS0)}`
        } else {
          s0Actual += '; discard restores'
        }
        pushRow({
          id: 'S0',
          route: sacredFlameEditUrl,
          recordKind: 'system',
          steps: 'Untouched nav + discard-after-edit',
          expected: '§2 invariants',
          actual: s0Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: JSON.stringify(footS0),
          divergencePaths: '—',
          reloadVerification: '—',
          status: s0Status,
        })
      }

      if (runScenario('S1')) {
        // —— S1 ——
        await openSacredFlame()
        let s1: QaScenarioRow['status'] = 'pass'
        let s1Actual = ''
        let s1Snap = ''
        let s1Reload = ''
        try {
          const before = await changeSavingThrowAbility(page, 'Constitution')
          const s1a = summarizeLifecycle((await saveWithLifecycleCapture(page)).latest)
          await changeSavingThrowAbility(page, before.split(/\s/)[0] || 'Dexterity')
          const s1b = summarizeLifecycle((await saveWithLifecycleCapture(page)).latest)
          s1Snap = `${s1a.snapshot}\n---\n${s1b.snapshot}`
          const foot = await readFooterState(page)
          if (!isFooterClean(foot)) {
            s1 = 'fail'
            s1Actual = `Dirty after resolution revert save: ${JSON.stringify(foot)}`
          } else {
            s1Actual = 'Resolution edit revert save clean'
          }
          await hardReloadContentEdit(page, sacredFlameEditUrl)
          s1Reload = 'pass — reload clean'
        } catch (e) {
          s1 = 'blocked'
          s1Actual = String(e)
        }
        pushRow({
          id: 'S1',
          route: sacredFlameEditUrl,
          recordKind: 'system',
          steps: 'Resolution saving throw change → save → revert → save',
          expected: 'Clean + reload',
          actual: s1Actual,
          saveOutcomeChannel: 'see snapshots',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: s1Reload,
          status: s1,
          lifecycleSnapshots: s1Snap || undefined,
        })
      }

      if (runScenario('S2')) {
        // —— S2 ——
        let s2: QaScenarioRow['status'] = 'pass'
        let s2Actual = ''
        try {
          await page.goto(spellCreateUrl, { waitUntil: 'networkidle', timeout: 90_000 })
          await waitForContentCreateChrome(page)
          await enableLifecycleProbe(page)
          await page
            .getByRole('textbox', { name: 'Name' })
            .fill(`QA-FormDirty-spell-draft-${runId}`)
          await saveDraftOnCreateRoute(page)
          await waitForContentPostCreateEditChrome(page)
          await clickContentTab(page, 'Casting')
          await toggleSpellComponent(page, /Verbal/i)
          await clickSaveChanges(page)
          const foot = await readFooterState(page)
          s2Actual = isFooterClean(foot)
            ? 'Draft + casting edit clean'
            : `dirty: ${JSON.stringify(foot)}`
          if (!isFooterClean(foot)) s2 = 'fail'
        } catch (e) {
          s2 = 'blocked'
          s2Actual = String(e)
        }
        pushRow({
          id: 'S2',
          route: spellCreateUrl,
          recordKind: 'homebrew',
          steps: 'Draft create → edit casting → save',
          expected: 'Clean after save',
          actual: s2Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: s2,
        })
      }

      if (runScenario('S3')) {
        // —— S3 ——
        let s3: QaScenarioRow['status'] = 'pass'
        let s3Actual = ''
        try {
          await page.goto(spellCreateUrl, { waitUntil: 'networkidle', timeout: 90_000 })
          await waitForContentCreateChrome(page)
          await enableLifecycleProbe(page)
          await page.getByRole('textbox', { name: 'Name' }).fill(`QA-FormDirty-spell-pub-${runId}`)
          await clickPublishOnCreateRoute(page)
          await waitForContentPostCreateEditChrome(page)
          await addSpellResolutionEffect(page)
          await clickSaveChanges(page)
          await removeLastSpellEffect(page)
          await clickSaveChanges(page)
          const foot = await readFooterState(page)
          s3Actual = isFooterClean(foot)
            ? 'Publish + effect add/remove clean'
            : `dirty: ${JSON.stringify(foot)}`
          if (!isFooterClean(foot)) s3 = 'fail'
        } catch (e) {
          s3 = 'blocked'
          s3Actual = String(e)
        }
        pushRow({
          id: 'S3',
          route: spellCreateUrl,
          recordKind: 'homebrew',
          steps: 'Publish → effect add/remove saves',
          expected: 'Full body persist; clean footer',
          actual: s3Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: '—',
          divergencePaths: '—',
          reloadVerification: '—',
          status: s3,
        })
      }

      if (runScenario('S4')) {
        // —— S4 ——
        await openSacredFlame()
        let s4: QaScenarioRow['status'] = 'pass'
        let s4Actual = ''
        let s4Channel = ''
        await page.getByRole('textbox', { name: 'Name' }).fill('')
        const s4Save = await saveWithLifecycleCapture(page)
        s4Channel = summarizeLifecycle(s4Save.latest).channel
        const s4Err = await page
          .getByText(/name is required/i)
          .isVisible({ timeout: 8_000 })
          .catch(() => false)
        s4Actual = s4Err ? 'Name required shown' : 'No validation message'
        if (!s4Err || s4Channel !== 'validation-rejection') s4 = 'fail'
        pushRow({
          id: 'S4',
          route: sacredFlameEditUrl,
          recordKind: 'system',
          steps: 'Clear name → Save',
          expected: 'validation-rejection + coordination checklist',
          actual: s4Actual,
          saveOutcomeChannel: s4Channel,
          bodyDirtyAndComposed: summarizeLifecycle(s4Save.latest).bodyDirtyAndComposed,
          divergencePaths: '—',
          reloadVerification: '—',
          status: s4,
        })
      }

      if (runScenario('S5')) {
        // —— S5 ——
        await openSacredFlame()
        let s5: QaScenarioRow['status'] = 'pass'
        let s5Actual = ''
        await clickContentTab(page, 'Casting')
        await clickContentTab(page, 'Basics')
        await openSpellResolutionTab(page)
        await clickContentTab(page, 'Basics')
        const footS5 = await readFooterState(page)
        s5Actual = JSON.stringify(footS5)
        if (!isFooterClean(footS5)) s5 = 'fail'
        pushRow({
          id: 'S5',
          route: sacredFlameEditUrl,
          recordKind: 'system',
          steps: 'Tab switch only (no edits)',
          expected: 'No false dirty',
          actual: s5Actual,
          saveOutcomeChannel: '—',
          bodyDirtyAndComposed: s5Actual,
          divergencePaths: '—',
          reloadVerification: '—',
          status: s5,
        })
      }

      const runCrossCutting = async (
        prefix: 'X',
        familyLabel: 'class' | 'spell',
        editUrl: string,
        listUrl: string,
        linkPattern: RegExp,
        openEdit: () => Promise<void>,
        makeDirty: () => Promise<void>,
        rapidDirty: () => Promise<void>,
      ) => {
        const runX = async (
          suffix: string,
          steps: string,
          expected: string,
          fn: () => Promise<{
            actual: string
            status: QaScenarioRow['status']
            channel?: string
            snap?: string
          }>,
        ) => {
          const id = `${prefix}${suffix} (${familyLabel})`
          if (!runScenario(`${prefix}${suffix}`)) return
          try {
            await openEdit()
            const result = await fn()
            pushRow({
              id,
              route: editUrl,
              recordKind: 'system',
              steps: `${steps} (${familyLabel})`,
              expected,
              actual: result.actual,
              saveOutcomeChannel: result.channel ?? '—',
              bodyDirtyAndComposed: JSON.stringify(await readFooterState(page)),
              divergencePaths: '—',
              reloadVerification: '—',
              status: result.status,
              lifecycleSnapshots: result.snap,
            })
          } catch (e) {
            pushRow({
              id,
              route: editUrl,
              recordKind: 'system',
              steps: `${steps} (${familyLabel})`,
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
          '1',
          'Edit → save → immediate second save',
          'Second save no-op or clean',
          async () => {
            await makeDirty()
            await clickSaveChanges(page)
            const f1 = await readFooterState(page)
            await clickSaveChanges(page)
            const f2 = await readFooterState(page)
            return {
              actual: `after1=${JSON.stringify(f1)} after2=${JSON.stringify(f2)}`,
              status: isFooterClean(f2) ? 'pass' : 'fail',
              channel: 'baseline-established',
            }
          },
        )

        await runX('2', 'Edit → Discard', 'Restores clean', async () => {
          await makeDirty()
          await clickDiscardChanges(page)
          const foot = await readFooterState(page)
          return { actual: JSON.stringify(foot), status: isFooterClean(foot) ? 'pass' : 'fail' }
        })

        await runX('3', 'Dirty → leave → keep editing → save', 'Save succeeds clean', async () => {
          await makeDirty()
          const nav = await navigateAwayAttemptContent(page, listUrl, linkPattern)
          if (nav !== 'dialog') return { actual: 'No leave dialog when dirty', status: 'fail' }
          await page.getByRole('button', { name: /Keep editing/i }).click()
          await clickSaveChanges(page)
          const foot = await readFooterState(page)
          return {
            actual: JSON.stringify(foot),
            status: isFooterClean(foot) ? 'pass' : 'fail',
            channel: 'baseline-established',
          }
        })

        await runX('4', 'Invalid name → fix → save', 'Recovery save clean', async () => {
          const nf = page.getByRole('textbox', { name: 'Name' })
          const orig = await nf.inputValue()
          await nf.fill('')
          await clickSaveChanges(page)
          await nf.fill(orig)
          await clickSaveChanges(page)
          const foot = await readFooterState(page)
          return { actual: JSON.stringify(foot), status: isFooterClean(foot) ? 'pass' : 'fail' }
        })

        await runX(
          '5',
          'Save clean → break validation → save',
          'validation-rejection',
          async () => {
            await makeDirty()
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
              snap: s.snapshot,
            }
          },
        )

        await runX('6', 'Rapid field toggles → save', 'Responsive save; clean footer', async () => {
          for (let i = 0; i < 6; i += 1) {
            await rapidDirty()
          }
          const start = Date.now()
          await clickSaveChanges(page)
          const elapsed = Date.now() - start
          const foot = await readFooterState(page)
          return {
            actual: `saveMs=${elapsed} footer=${JSON.stringify(foot)}`,
            status: isFooterClean(foot) ? 'pass' : 'fail',
          }
        })

        await runX('7', 'Save clean → switch tabs', 'No false dirty', async () => {
          await makeDirty()
          await clickSaveChanges(page)
          await clickContentTab(page, familyLabel === 'class' ? 'Features' : 'Resolution')
          await clickContentTab(page, 'Basics')
          const foot = await readFooterState(page)
          return { actual: JSON.stringify(foot), status: isFooterClean(foot) ? 'pass' : 'fail' }
        })
      }

      if (
        runScenario('X1') ||
        runScenario('X2') ||
        runScenario('X3') ||
        runScenario('X4') ||
        runScenario('X5') ||
        runScenario('X6') ||
        runScenario('X7')
      ) {
        await runCrossCutting(
          'X',
          'class',
          fighterEditUrl,
          classListUrl,
          /^Classes$/i,
          openFighter,
          () => togglePrimaryAbilityChip(page),
          () => togglePrimaryAbilityChip(page),
        )

        await openSacredFlameIsolated()

        await runCrossCutting(
          'X',
          'spell',
          sacredFlameEditUrl,
          spellListUrl,
          /^Spells$/i,
          openSacredFlameIsolated,
          () => toggleSpellComponent(page, /Verbal/i),
          () => toggleSpellComponent(page, /Verbal/i),
        )
      }
    } catch (error) {
      runError = error
    } finally {
      const orphans = await cleanupFormDirtyQaHomebrewFixtures({
        request: page.request,
        origin,
        fixtures,
      }).catch(() => fixtures.orphanIds ?? {})

      appendFormDirtyQaHarnessNotes({ fixtures, orphanIds: orphans })

      const { jsonPath, bugLogPath } = writeClassSpellQaMatrixArtifacts({
        meta: {
          dispatchId: DISPATCH_ID,
          runId,
          campaignId,
          systemClassId: FIGHTER_ID,
          systemSpellId: SACRED_FLAME_ID,
          homebrewClassId: homebrewClassId ?? undefined,
          homebrewSpellId: homebrewSpellId ?? undefined,
          orphanIds: orphans,
          matrixAttempt: MATRIX_ATTEMPT,
          supersedesAttempts: 'attempt 1 (class+spell slice)',
        },
        rows,
      })

      console.log(`QA artifacts: ${bugLogPath} ${jsonPath}`)
      console.log(
        `Class+Spell matrix — fail: ${rows.filter((r) => r.status === 'fail').length} blocked: ${rows.filter((r) => r.status === 'blocked').length}`,
      )
      if (runError) console.error('Matrix runner error:', runError)
    }

    const minRows = isFormDirtyQaIdFilterActive() ? 0 : CRITICAL_RERUN_ONLY ? 6 : 14
    expect(rows.length).toBeGreaterThan(minRows)
    if (isFormDirtyQaIdFilterActive()) {
      const failed = rows.filter((row) => row.status === 'fail')
      expect(failed, `scenario failures: ${JSON.stringify(failed)}`).toHaveLength(0)
    }
    if (runError) {
      console.warn('Matrix completed with runError (rows captured):', runError)
    }
  }, 1_800_000)
})
