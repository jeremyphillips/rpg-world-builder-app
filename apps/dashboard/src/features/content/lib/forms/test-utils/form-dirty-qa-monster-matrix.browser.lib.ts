/**
 * Playwright helpers for Form dirty validation QA — monster matrix (dev proxy only).
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { TABBED_FORM_SECTIONS_ARIA_LABEL } from '@rpg/ui/form'
import type { Page } from 'playwright'

import {
  FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY,
  type FormSaveLifecycleAttemptRecord,
} from '../investigation/form-save-lifecycle.types'

import {
  waitForContentFormCreateChrome,
  waitForFormTabPanelActive,
  waitForPostCreateEditChrome,
  tabPanelIdFromLabel,
} from './form-dirty-qa-form-chrome.browser.lib'

export type QaScenarioStatus = 'pass' | 'fail' | 'skipped' | 'blocked' | 'unresolved'

export type QaScenarioRow = {
  id: string
  route: string
  recordKind: 'system' | 'homebrew'
  steps: string
  expected: string
  actual: string
  saveOutcomeChannel: string
  bodyDirtyAndComposed: string
  divergencePaths: string
  reloadVerification: string
  status: QaScenarioStatus
  mechanismHypothesis?: string
  lifecycleSnapshots?: string
  skipReason?: string
}

export type QaMatrixRunMeta = {
  dispatchId: string
  runId: string
  campaignId: string
  systemMonsterId: string
  homebrewMonsterId?: string
  orphanIds?: Record<string, string>
  matrixAttempt?: number
  supersedesAttempts?: string
}

const REPO_TMP = join(process.cwd(), '../..', '.tmp/agent-workflow')

export function writeQaMatrixArtifacts(input: { rows: QaScenarioRow[]; meta: QaMatrixRunMeta }): {
  jsonPath: string
  bugLogPath: string
} {
  mkdirSync(REPO_TMP, { recursive: true })
  const jsonPath = join(REPO_TMP, 'form-dirty-qa-monster-results.json')
  writeFileSync(jsonPath, JSON.stringify({ meta: input.meta, rows: input.rows }, null, 2), 'utf8')
  const bugLogPath = join(REPO_TMP, 'form-dirty-qa-bug-log-monster-20261217.md')
  writeFileSync(bugLogPath, renderBugLogMarkdown(input.meta, input.rows), 'utf8')
  return { jsonPath, bugLogPath }
}

function renderBugLogMarkdown(meta: QaMatrixRunMeta, rows: QaScenarioRow[]): string {
  const failCount = rows.filter((r) => r.status === 'fail').length
  const lines: string[] = [
    '# Form dirty validation QA — Monster slice',
    '',
    `- **Dispatch:** \`${meta.dispatchId}\``,
    `- **Run ID:** \`${meta.runId}\``,
    `- **Campaign:** \`${meta.campaignId}\``,
    `- **System monster:** \`${meta.systemMonsterId}\``,
    ...(meta.homebrewMonsterId ? [`- **Homebrew monster:** \`${meta.homebrewMonsterId}\``] : []),
    ...(meta.orphanIds && Object.keys(meta.orphanIds).length > 0
      ? [`- **Orphan IDs:** \`${JSON.stringify(meta.orphanIds)}\``]
      : []),
    `- **Fail count:** ${failCount}`,
    ...(meta.matrixAttempt
      ? [
          `- **Matrix attempt:** ${meta.matrixAttempt}${meta.supersedesAttempts ? ` (supersedes ${meta.supersedesAttempts})` : ''}`,
        ]
      : []),
    '',
    '**Footer convention:** clean ⇒ both `Save changes` and `Discard changes` disabled.',
    '',
    '## Fixture inventory',
    '',
    '| Key | Value |',
    '| --- | --- |',
    `| campaignId | \`${meta.campaignId}\` |`,
    `| homebrewMonsterId | \`${meta.homebrewMonsterId ?? '—'}\` |`,
    '',
    '## Scenario rows',
    '',
  ]

  for (const row of rows) {
    lines.push(`### ${row.id}`)
    lines.push('')
    lines.push(`| Field | Value |`)
    lines.push(`| --- | --- |`)
    lines.push(`| Route | \`${row.route}\` |`)
    lines.push(`| Record | ${row.recordKind} |`)
    lines.push(`| Status | **${row.status}** |`)
    if (row.skipReason) lines.push(`| Skip reason | ${row.skipReason} |`)
    lines.push(`| Steps | ${row.steps} |`)
    lines.push(`| Expected | ${row.expected} |`)
    lines.push(`| Actual | ${row.actual} |`)
    lines.push(`| Save outcome channel | ${row.saveOutcomeChannel} |`)
    lines.push(`| bodyDirty + composed | ${row.bodyDirtyAndComposed} |`)
    lines.push(`| Divergence paths | ${row.divergencePaths} |`)
    lines.push(`| Reload verification | ${row.reloadVerification} |`)
    if (row.mechanismHypothesis) {
      lines.push(`| Mechanism hypothesis (§6) | ${row.mechanismHypothesis} |`)
    }
    if (row.lifecycleSnapshots) {
      lines.push('')
      lines.push('<details><summary>Lifecycle probe snapshots</summary>')
      lines.push('')
      lines.push('```json')
      lines.push(row.lifecycleSnapshots)
      lines.push('```')
      lines.push('')
      lines.push('</details>')
    }
    lines.push('')
  }

  return lines.join('\n')
}

/** Set lifecycle flag before first navigation so dev probes record from mount. */
export async function installLifecycleProbeInitScript(page: Page): Promise<void> {
  await page.addInitScript((enabledKey) => {
    const win = window as unknown as Record<string, unknown>
    win[enabledKey] = true
  }, FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY)
}

export async function enableLifecycleProbe(page: Page): Promise<void> {
  await page.evaluate((enabledKey) => {
    const win = window as unknown as Record<string, unknown>
    win[enabledKey] = true
    const lifecycle = win.__FORM_SAVE_LIFECYCLE__ as { enable?: () => void } | undefined
    lifecycle?.enable?.()
  }, FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY)
}

export async function clearLifecycleRecords(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__FORM_SAVE_LIFECYCLE__?.clear?.()
  })
}

export async function readLifecycleRecords(page: Page): Promise<FormSaveLifecycleAttemptRecord[]> {
  const records = await page.evaluate(() => {
    const raw = window.__FORM_SAVE_LIFECYCLE__?.getRecords?.()
    return Array.isArray(raw) ? raw : []
  })
  return records as FormSaveLifecycleAttemptRecord[]
}

export async function readFooterState(page: Page): Promise<{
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

export async function waitForSaveSettled(page: Page, timeoutMs = 45_000): Promise<void> {
  const saving = page.getByRole('button', { name: /^Saving/i })
  await saving.waitFor({ state: 'hidden', timeout: timeoutMs }).catch(() => undefined)
  const save = page.getByRole('button', { name: /^Save changes$/i })
  await save.waitFor({ state: 'visible', timeout: 10_000 }).catch(() => undefined)
  await page
    .waitForFunction(
      () => {
        const buttons = Array.from(document.querySelectorAll('button'))
        return !buttons.some((b) => /^Saving/i.test(b.textContent ?? ''))
      },
      undefined,
      { timeout: 5_000 },
    )
    .catch(() => undefined)
}

export async function clickSaveChanges(page: Page): Promise<void> {
  const save = page.getByRole('button', { name: /^Save changes$/i })
  await save.click({ timeout: 15_000 })
  await waitForSaveSettled(page)
}

/** Fire Save without waiting for the in-flight submit to finish (coordination X8–X11). */
export async function clickSaveChangesImmediate(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Save changes$/i }).click({ timeout: 15_000 })
}

export async function isSaveSubmitInFlight(page: Page): Promise<boolean> {
  return page
    .getByRole('button', { name: /^Saving/i })
    .isVisible()
    .catch(() => false)
}

export async function clickDiscardChanges(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Discard changes$/i }).click({ timeout: 15_000 })
  await page
    .waitForFunction(
      () => {
        const discard = Array.from(document.querySelectorAll('button')).find((button) =>
          /^Discard changes$/i.test(button.textContent ?? ''),
        )
        const save = Array.from(document.querySelectorAll('button')).find((button) =>
          /^Save changes$/i.test(button.textContent ?? ''),
        )
        return discard?.disabled === true && save?.disabled === true
      },
      undefined,
      { timeout: 15_000 },
    )
    .catch(() => undefined)
  await page
    .getByRole('button', { name: /^Discard changes$/i })
    .waitFor({ state: 'visible', timeout: 10_000 })
    .catch(() => undefined)
}

export async function clickTab(page: Page, name: string): Promise<void> {
  await waitForMonsterEditChrome(page).catch(() => undefined)
  const sections = page.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL })
  await sections.waitFor({ state: 'visible', timeout: 60_000 })
  const tab = sections.getByRole('button', { name: new RegExp(`^${name}$`, 'i') })
  await tab.scrollIntoViewIfNeeded({ timeout: 15_000 }).catch(() => undefined)
  await tab.click({ timeout: 30_000 })
  await waitForFormTabPanelActive(page, name).catch(() => undefined)
  await page.locator(`[data-tab-panel="${tabPanelIdFromLabel(name)}"]`).waitFor({
    state: 'visible',
    timeout: 30_000,
  })
}

export function formSurface(page: Page) {
  return page.locator('main [data-tab-panel][data-state="active"]').first()
}

export async function scrollFormPanelBy(page: Page, deltaY: number): Promise<void> {
  await formSurface(page).evaluate((panel, dy) => {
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
  }, deltaY)
  await page.waitForTimeout(250)
}

export async function scrollIntoFormView(
  page: Page,
  target: ReturnType<Page['locator']>,
): Promise<void> {
  const first = target.first()
  if (await first.isVisible({ timeout: 3_000 }).catch(() => false)) {
    await first.scrollIntoViewIfNeeded({ timeout: 20_000 })
    return
  }
  for (let i = 0; i < 8; i += 1) {
    await scrollFormPanelBy(page, 320)
    if (await first.isVisible({ timeout: 800 }).catch(() => false)) {
      await first.scrollIntoViewIfNeeded({ timeout: 15_000 })
      return
    }
  }
}

export async function toggleSizeChip(page: Page, label: string): Promise<void> {
  await clickTab(page, 'Identity')
  const chip = formSurface(page).getByRole('checkbox', { name: new RegExp(`^${label}$`, 'i') })
  await scrollIntoFormView(page, chip)
  await chip.click({ timeout: 15_000 })
  await page.waitForTimeout(200)
}

export async function toggleFirstAlternateSize(
  page: Page,
): Promise<{ label: string; checkedAfter: boolean }> {
  await clickTab(page, 'Identity')
  const chips = formSurface(page).getByRole('checkbox')
  const count = await chips.count()
  for (let i = 0; i < count; i += 1) {
    const chip = chips.nth(i)
    const name = (await chip.getAttribute('aria-label')) ?? (await chip.innerText())
    if (!name) continue
    const wasChecked = (await chip.getAttribute('aria-checked')) === 'true'
    await scrollIntoFormView(page, chip)
    await chip.click()
    await page.waitForTimeout(200)
    const checkedAfter = (await chip.getAttribute('aria-checked')) === 'true'
    if (wasChecked !== checkedAfter) {
      return { label: name.trim(), checkedAfter }
    }
  }
  throw new Error('No size chip toggled')
}

function traitsTabSurface(page: Page) {
  return page.locator('[data-tab-panel="traits"]')
}

export async function traitsMasterDetailNav(page: Page) {
  const nav = page.getByRole('navigation', { name: /^Traits$/i })
  if (await nav.isVisible({ timeout: 2_000 }).catch(() => false)) {
    return nav
  }
  return traitsTabSurface(page)
}

export async function openTraitsTab(page: Page): Promise<void> {
  await clickTab(page, 'Traits')
  await traitsTabSurface(page)
    .getByRole('button', { name: /^Add$/i })
    .first()
    .waitFor({ state: 'visible', timeout: 30_000 })
}

async function clickTraitsAdd(page: Page): Promise<void> {
  const traitsNav = await traitsMasterDetailNav(page)
  const addInNav = traitsNav.getByRole('button', { name: /^Add$/i }).first()
  if (await addInNav.isVisible({ timeout: 1_500 }).catch(() => false)) {
    await addInNav.click()
    return
  }
  await traitsTabSurface(page).getByRole('button', { name: /^Add$/i }).first().click()
}

async function waitForSaveAuthoringChrome(page: Page): Promise<boolean> {
  const targetAbility = page.getByRole('combobox', { name: /^Target ability$/i })
  return targetAbility
    .waitFor({ state: 'visible', timeout: 12_000 })
    .then(() => true)
    .catch(() => false)
}

async function acquireDeathBurstSaveAuthoring(page: Page): Promise<void> {
  const deathBurst = page.getByRole('menuitem', { name: /death burst/i }).first()
  await deathBurst.waitFor({ state: 'visible', timeout: 20_000 })
  await deathBurst.click()
  const custom = page.getByRole('menuitem', { name: /custom configuration/i })
  if (await custom.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await custom.click()
  }
}

export async function addSavingThrowTrait(page: Page): Promise<void> {
  await openTraitsTab(page)
  await clickTraitsAdd(page)
  await page.keyboard.press('End')
  const saveTrait = page.getByRole('menuitem', { name: /saving throw/i }).first()
  const saveMenuVisible = await saveTrait
    .waitFor({ state: 'visible', timeout: 10_000 })
    .then(() => true)
    .catch(() => false)
  if (saveMenuVisible) {
    await saveTrait.scrollIntoViewIfNeeded({ timeout: 10_000 })
    await saveTrait.click()
    await page.keyboard.press('Escape')
  }
  let chromeReady = saveMenuVisible ? await waitForSaveAuthoringChrome(page) : false
  if (!chromeReady) {
    await page.keyboard.press('Escape')
    await clickTraitsAdd(page)
    await acquireDeathBurstSaveAuthoring(page)
    chromeReady = await waitForSaveAuthoringChrome(page)
  }
  if (!chromeReady) {
    throw new Error(
      'Saving throw authoring chrome did not mount (create:save and Death Burst fallback)',
    )
  }
  const targetAbility = page.getByRole('combobox', { name: /^Target ability$/i })
  await scrollIntoFormView(page, targetAbility)
  await page
    .getByRole('group', { name: /Saving throw/i })
    .waitFor({ state: 'visible', timeout: 15_000 })
  const traitNameField = page.locator('main').getByRole('textbox', { name: 'Name' }).last()
  if (await traitNameField.isVisible({ timeout: 3_000 }).catch(() => false)) {
    const value = await traitNameField.inputValue()
    if (!value.trim()) {
      await traitNameField.fill('QA Death Burst')
    }
  }
}

export function isFormFooterClean(state: {
  saveDisabled: boolean
  discardDisabled: boolean
}): boolean {
  return state.saveDisabled && state.discardDisabled
}

export const FORM_DIRTY_QA_TRAIT_ROW_NAME = 'QA Death Burst'

export type TraitDeleteAffordance =
  | { kind: 'delete-available' }
  | { kind: 'product-no-delete'; overflowLabels: string[]; rowLabel: string }
  | { kind: 'overflow-missing'; rowLabel: string }

export async function probeTraitDeleteAffordance(page: Page): Promise<TraitDeleteAffordance> {
  await openTraitsTab(page)
  const qaRow = page.getByRole('button', { name: /QA Death Burst/i }).first()
  const genericRow = page.getByRole('button', { name: /Death Burst|Unnamed Trait/i }).first()
  const row = (await qaRow.isVisible({ timeout: 3_000 }).catch(() => false)) ? qaRow : genericRow
  const rowLabel = ((await row.innerText().catch(() => '')) || 'trait row').trim()
  await row.click({ timeout: 15_000 })
  const qaActions = page.getByRole('button', { name: /Actions for QA Death Burst/i })
  const deathBurstActions = page.getByRole('button', { name: /Actions for Death Burst/i })
  const unnamedActions = page.getByRole('button', { name: /Actions for Unnamed Trait/i })
  const actions =
    (await qaActions.count()) > 0
      ? qaActions.last()
      : (await deathBurstActions.count()) > 0
        ? deathBurstActions.last()
        : (await unnamedActions.count()) > 0
          ? unnamedActions.last()
          : page.getByRole('button', { name: /Actions for /i }).last()
  if (!(await actions.isVisible({ timeout: 8_000 }).catch(() => false))) {
    return { kind: 'overflow-missing', rowLabel }
  }
  await scrollIntoFormView(page, actions)
  await actions.click()
  await page.waitForTimeout(400)
  const overflowLabels = await page
    .getByRole('menuitem')
    .allInnerTexts()
    .catch(() => [] as string[])
  const hasDelete = overflowLabels.some((label) => /delete trait/i.test(label))
  await page.keyboard.press('Escape').catch(() => undefined)
  if (!hasDelete) {
    return { kind: 'product-no-delete', overflowLabels, rowLabel }
  }
  return { kind: 'delete-available' }
}

async function clickTraitRowOverflowDelete(page: Page): Promise<void> {
  await openTraitsTab(page)
  const qaRow = page.getByRole('button', { name: /QA Death Burst/i }).first()
  const genericRow = page.getByRole('button', { name: /Death Burst|Unnamed Trait/i }).first()
  const row = (await qaRow.isVisible({ timeout: 3_000 }).catch(() => false)) ? qaRow : genericRow
  const rowLabel = ((await row.innerText().catch(() => '')) || 'trait row').trim()
  await row.click({ timeout: 15_000 })
  const qaActions = page.getByRole('button', { name: /Actions for QA Death Burst/i })
  const deathBurstActions = page.getByRole('button', { name: /Actions for Death Burst/i })
  const unnamedActions = page.getByRole('button', { name: /Actions for Unnamed Trait/i })
  const actions =
    (await qaActions.count()) > 0
      ? qaActions.last()
      : (await deathBurstActions.count()) > 0
        ? deathBurstActions.last()
        : (await unnamedActions.count()) > 0
          ? unnamedActions.last()
          : page.getByRole('button', { name: /Actions for /i }).last()
  if (!(await actions.isVisible({ timeout: 8_000 }).catch(() => false))) {
    throw new Error(`overflow-missing: no Actions control for trait row "${rowLabel}"`)
  }
  await scrollIntoFormView(page, actions)
  await actions.click()
  await page.waitForTimeout(400)
  const overflowLabels = await page
    .getByRole('menuitem')
    .allInnerTexts()
    .catch(() => [] as string[])
  if (!overflowLabels.some((label) => /delete trait/i.test(label))) {
    await page.keyboard.press('Escape').catch(() => undefined)
    throw new Error(
      `product-no-delete: overflow on "${rowLabel}" lacks Delete trait (items: ${overflowLabels.join(', ') || 'none'})`,
    )
  }
  await page.getByRole('menuitem', { name: /Delete trait/i }).click({ timeout: 10_000 })
  const confirm = page.getByRole('alertdialog').filter({ hasText: /Delete trait/i })
  if (await confirm.isVisible({ timeout: 3_000 }).catch(() => false)) {
    await confirm.getByRole('button', { name: /^Delete$/i }).click()
  }
  await page.waitForTimeout(400)
}

export async function deleteFirstAuthoredTrait(page: Page, recoverEditUrl?: string): Promise<void> {
  try {
    await clickTraitRowOverflowDelete(page)
  } catch (error) {
    if (!recoverEditUrl) throw error
    await hardReloadEdit(page, recoverEditUrl)
    await clickTraitRowOverflowDelete(page)
  }
}

export async function saveWithLifecycleCapture(page: Page): Promise<{
  records: FormSaveLifecycleAttemptRecord[]
  latest?: FormSaveLifecycleAttemptRecord
}> {
  await enableLifecycleProbe(page)
  const beforeLen = (await readLifecycleRecords(page)).length
  await clickSaveChanges(page)
  await page
    .waitForFunction(
      (prev) => (window.__FORM_SAVE_LIFECYCLE__?.getRecords?.()?.length ?? 0) > prev,
      beforeLen,
      { timeout: 12_000 },
    )
    .catch(() => undefined)
  await page.waitForTimeout(400)
  const records = await readLifecycleRecords(page)
  const newRecords = records.slice(beforeLen)
  return { records: newRecords, latest: newRecords.at(-1) }
}

export async function saveDraftOnCreateRoute(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Save draft$/i }).click({ timeout: 15_000 })
  await waitForSaveSettled(page)
  await page
    .waitForURL(/\/(monsters|classes|spells)\/[^/]+\/edit/, { timeout: 120_000 })
    .catch(() => undefined)
}

export async function clickPublishOnCreateRoute(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Publish$/i }).click({ timeout: 15_000 })
  await waitForSaveSettled(page)
  await page
    .waitForURL(/\/(monsters|classes|spells)\/[^/]+\/edit/, { timeout: 120_000 })
    .catch(() => undefined)
}

export function summarizeLifecycle(latest?: FormSaveLifecycleAttemptRecord): {
  channel: string
  bodyDirtyAndComposed: string
  divergencePaths: string
  snapshot: string
} {
  if (!latest) {
    return {
      channel: '—',
      bodyDirtyAndComposed: '—',
      divergencePaths: '—',
      snapshot: '[]',
    }
  }
  const channel = latest.outcomeChannel ?? '—'
  const comp = latest.dirtyComposition ?? latest.stages['dirty-composition']
  const bodyDirtyAndComposed =
    comp && typeof comp === 'object' ? JSON.stringify(comp) : String(comp ?? '—')
  const divergence = latest.stages['path-divergence-report']
  const divergencePaths = divergence ? JSON.stringify(divergence).slice(0, 2000) : '—'
  const snapshot = JSON.stringify(
    {
      attemptId: latest.attemptId,
      outcomeChannel: latest.outcomeChannel,
      dirtyComposition: latest.dirtyComposition,
      pathDivergence: divergence,
      errorMessage: latest.errorMessage,
      supersededContext: latest.stages['superseded-context'],
      persistSupersededMutations: latest.stages['persist-superseded-mutation'],
      persistWindowTransitions: latest.stages['persist-window-transition'],
    },
    null,
    2,
  )
  return { channel, bodyDirtyAndComposed, divergencePaths, snapshot }
}

export async function hardReloadEdit(page: Page, editUrl: string): Promise<void> {
  await page.goto(editUrl, { waitUntil: 'domcontentloaded', timeout: 90_000 })
  await waitForMonsterEditChrome(page)
  await enableLifecycleProbe(page)
}

export async function navigateAwayInApp(
  page: Page,
  listUrl: string,
): Promise<'dialog' | 'navigated'> {
  const listPath = new URL(listUrl).pathname
  const exactLink = page.locator(`a[href="${listPath}"]`).first()
  if (await exactLink.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await exactLink.click({ timeout: 15_000 })
  } else {
    await page
      .getByRole('link', { name: /^Monsters$/i })
      .first()
      .click({ timeout: 15_000 })
  }
  await Promise.race([
    page.waitForURL((url) => !url.pathname.includes('/edit'), { timeout: 8_000 }),
    page
      .getByRole('dialog')
      .filter({ hasText: /Discard changes/i })
      .waitFor({ state: 'visible', timeout: 8_000 }),
  ]).catch(() => undefined)
  const dialog = page.getByRole('dialog').filter({ hasText: /Discard changes/i })
  const hasDialog = await dialog.isVisible({ timeout: 500 }).catch(() => false)
  if (hasDialog) return 'dialog'
  return 'navigated'
}

export async function navigateAwayAttempt(
  page: Page,
  listUrl: string,
): Promise<'dialog' | 'navigated'> {
  const inApp = await navigateAwayInApp(page, listUrl).catch(() => null)
  if (inApp === 'dialog') return 'dialog'
  if (inApp === 'navigated' && !page.url().includes('/edit')) return 'navigated'
  await page
    .goto(listUrl, { waitUntil: 'domcontentloaded', timeout: 30_000 })
    .catch(() => undefined)
  const dialog = page.getByRole('dialog').filter({ hasText: /Discard changes/i })
  const hasDialog = await dialog.isVisible({ timeout: 2_000 }).catch(() => false)
  if (hasDialog) return 'dialog'
  return 'navigated'
}

export async function waitForMonsterEditChrome(page: Page): Promise<void> {
  await page.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL }).waitFor({
    state: 'visible',
    timeout: 60_000,
  })
  await page.getByRole('textbox', { name: 'Name' }).waitFor({ state: 'visible', timeout: 60_000 })
}

export async function waitForMonsterCreateChrome(page: Page): Promise<void> {
  await waitForContentFormCreateChrome(page)
}

export async function waitForMonsterPostCreateEditChrome(page: Page): Promise<void> {
  await waitForPostCreateEditChrome(page)
  await waitForMonsterEditChrome(page)
}

export async function expectLeaveDialog(page: Page, expected: boolean): Promise<boolean> {
  const dialog = page.getByRole('dialog').filter({ hasText: /Discard changes/i })
  const visible = await dialog.isVisible({ timeout: 3_000 }).catch(() => false)
  return visible === expected
}
