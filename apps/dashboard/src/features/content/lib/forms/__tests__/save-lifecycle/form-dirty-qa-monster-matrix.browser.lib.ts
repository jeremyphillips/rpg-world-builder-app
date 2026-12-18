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
} from '../../save-diagnostics/form-save-lifecycle.types'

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

export async function readLifecycleHarnessDiagnostics(page: Page): Promise<{
  probeEnabled: boolean
  recordCount: number
}> {
  return page.evaluate((enabledKey) => {
    const win = window as unknown as Record<string, unknown>
    const raw = window.__FORM_SAVE_LIFECYCLE__?.getRecords?.()
    return {
      probeEnabled: win[enabledKey] === true,
      recordCount: Array.isArray(raw) ? raw.length : 0,
    }
  }, FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY)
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

/** Wait until Save changes is visible and enabled (dirty footer ready). */
export async function waitForSaveEnabled(page: Page, timeoutMs = 30_000): Promise<void> {
  const save = page.getByRole('button', { name: /^Save changes$/i })
  await save.waitFor({ state: 'visible', timeout: timeoutMs })
  await page.waitForFunction(
    () => {
      const buttons = Array.from(document.querySelectorAll('button'))
      const saveBtn = buttons.find((b) => /^Save changes$/i.test(b.textContent ?? ''))
      return Boolean(saveBtn && !saveBtn.disabled)
    },
    undefined,
    { timeout: timeoutMs },
  )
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

/** X8: two Save dispatches before Playwright re-waits for post-click disabled state. */
export async function clickSaveChangesDoubleImmediate(page: Page): Promise<void> {
  await waitForSaveEnabled(page)
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'))
    const saveBtn = buttons.find((b) => /^Save changes$/i.test(b.textContent ?? '')) as
      | HTMLButtonElement
      | undefined
    if (!saveBtn?.disabled) {
      saveBtn?.click()
      saveBtn?.click()
      return
    }
    throw new Error('Save changes not enabled for double immediate click')
  })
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

async function safeScrollIntoFormView(
  page: Page,
  target: ReturnType<Page['locator']>,
): Promise<void> {
  try {
    await scrollIntoFormView(page, target)
  } catch {
    // Save/reconcile may replace the detail rail; click proceeds when the control is still mounted.
  }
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

const SIZE_CHIP_NAME = /^(Tiny|Small|Medium|Large|Huge|Gargantuan)$/i

export async function toggleFirstAlternateSize(
  page: Page,
): Promise<{ label: string; checkedAfter: boolean }> {
  await clickTab(page, 'Identity')
  const chips = formSurface(page).getByRole('checkbox', { name: SIZE_CHIP_NAME })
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
  throw new Error('No size chip toggled on Identity tab')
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

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Stable list-row label for overlay trait add/delete harness steps (system + homebrew). */
export const FORM_DIRTY_QA_TRAIT_ROW_NAME = 'QA P0 Harness Trait'

/** Zero-based traits list index for the overlay row appended by `addSavingThrowTrait`. */
let harnessOverlayTraitListIndex: number | undefined

export async function fillHarnessTraitInlineTitle(page: Page, label: string): Promise<void> {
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

export async function stampHarnessTraitRowLabel(page: Page): Promise<void> {
  const label = FORM_DIRTY_QA_TRAIT_ROW_NAME
  await fillHarnessTraitInlineTitle(page, label)
  const nav = await traitsMasterDetailNav(page)
  await traitListRowButtons(nav)
    .filter({ hasText: label })
    .last()
    .waitFor({ state: 'visible', timeout: 15_000 })
  await page.waitForTimeout(200)
}

function traitListRowButtons(nav: Awaited<ReturnType<typeof traitsMasterDetailNav>>) {
  return nav.locator('li').getByRole('button')
}

async function selectHarnessOverlayTraitRow(page: Page): Promise<void> {
  await openTraitsTab(page)
  await waitForSaveSettled(page).catch(() => undefined)
  const nav = await traitsMasterDetailNav(page)
  const listRows = traitListRowButtons(nav)
  const rowCount = await listRows.count()
  if (
    harnessOverlayTraitListIndex !== undefined &&
    harnessOverlayTraitListIndex >= 0 &&
    harnessOverlayTraitListIndex < rowCount
  ) {
    await listRows.nth(harnessOverlayTraitListIndex).click({ timeout: 15_000 })
    return
  }
  const stamped = listRows.filter({ hasText: FORM_DIRTY_QA_TRAIT_ROW_NAME }).last()
  if (await stamped.isVisible({ timeout: 4_000 }).catch(() => false)) {
    await stamped.click({ timeout: 15_000 })
    return
  }
  // Post-save list title may revert to derived save copy while the overlay row remains persisted.
  const saveDerived = listRows.filter({ hasText: /Saving Throw|Unnamed Trait/i }).last()
  if (await saveDerived.isVisible({ timeout: 4_000 }).catch(() => false)) {
    await saveDerived.click({ timeout: 15_000 })
    return
  }
  const count = await listRows.count()
  if (count === 0) {
    throw new Error('harness trait row: traits nav has no selectable rows')
  }
  await listRows.nth(count - 1).click({ timeout: 15_000 })
}

async function harnessAuthoredTraitActionsButton(page: Page) {
  const actionsLabel = `Actions for ${FORM_DIRTY_QA_TRAIT_ROW_NAME}`
  const exact = page.getByRole('button', {
    name: new RegExp(`^${escapeRegExp(actionsLabel)}$`, 'i'),
  })
  if (
    await exact
      .last()
      .isVisible({ timeout: 2_500 })
      .catch(() => false)
  ) {
    return exact.last()
  }
  const fallback = page.getByRole('button', { name: /^Actions for /i }).last()
  await fallback.waitFor({ state: 'visible', timeout: 12_000 })
  return fallback
}

export async function addSavingThrowTrait(page: Page): Promise<void> {
  await openTraitsTab(page)
  await clickTraitsAdd(page)
  await page.keyboard.press('End')
  const saveTrait = page.getByRole('menuitem', { name: /saving throw/i }).first()
  const customTrait = page.getByRole('menuitem', { name: /custom trait/i }).first()
  let acquired: 'save' | 'custom' | 'death-burst' | null = null
  if (await saveTrait.isVisible({ timeout: 8_000 }).catch(() => false)) {
    await saveTrait.scrollIntoViewIfNeeded({ timeout: 10_000 })
    await saveTrait.click()
    await page.keyboard.press('Escape')
    if (await waitForSaveAuthoringChrome(page)) {
      acquired = 'save'
    }
  }
  if (!acquired && (await customTrait.isVisible({ timeout: 3_000 }).catch(() => false))) {
    await page.keyboard.press('Escape').catch(() => undefined)
    await clickTraitsAdd(page)
    await customTrait.click()
    await page.keyboard.press('Escape')
    acquired = 'custom'
  }
  if (!acquired) {
    await page.keyboard.press('Escape').catch(() => undefined)
    await clickTraitsAdd(page)
    await acquireDeathBurstSaveAuthoring(page)
    if (await waitForSaveAuthoringChrome(page)) {
      acquired = 'death-burst'
    }
  }
  if (!acquired) {
    throw new Error(
      'Trait acquisition failed (custom trait, create:save, and Death Burst fallback)',
    )
  }
  if (acquired === 'custom') {
    const rulesText = page.getByRole('textbox', { name: /rules text/i }).last()
    if (await rulesText.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await rulesText.fill('QA harness overlay trait body for save/delete cycle.')
    }
  }
  if (acquired === 'save' || acquired === 'death-burst') {
    const targetAbility = page.getByRole('combobox', { name: /^Target ability$/i })
    await scrollIntoFormView(page, targetAbility)
    await page
      .getByRole('group', { name: /Saving throw/i })
      .waitFor({ state: 'visible', timeout: 15_000 })
    const dcSource = page.getByRole('combobox', { name: /^DC source$/i })
    if (
      acquired === 'save' &&
      (await targetAbility.isVisible({ timeout: 2_000 }).catch(() => false))
    ) {
      await targetAbility.click()
      const firstOption = page.getByRole('option').first()
      if (await firstOption.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await firstOption.click()
      } else {
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')
      }
      await page.waitForTimeout(200)
    }
    if (acquired === 'save' && (await dcSource.isVisible({ timeout: 2_000 }).catch(() => false))) {
      const fixedOption = page.getByRole('option', { name: /^Fixed DC$/i })
      const currentDcKind = await dcSource.innerText().catch(() => '')
      if (!/fixed/i.test(currentDcKind)) {
        await dcSource.click()
        if (await fixedOption.isVisible({ timeout: 3_000 }).catch(() => false)) {
          await fixedOption.click()
        } else {
          await page.keyboard.press('ArrowDown')
          await page.keyboard.press('Enter')
        }
        await page.waitForTimeout(200)
      }
    }
  }
  await stampHarnessTraitRowLabel(page)
  const nav = await traitsMasterDetailNav(page)
  const afterCount = await traitListRowButtons(nav).count()
  harnessOverlayTraitListIndex = afterCount > 0 ? afterCount - 1 : 0
}

export function isFormFooterClean(state: {
  saveDisabled: boolean
  discardDisabled: boolean
}): boolean {
  return state.saveDisabled && state.discardDisabled
}

export type TraitDeleteAffordance =
  | { kind: 'delete-available' }
  | { kind: 'product-no-delete'; overflowLabels: string[]; rowLabel: string }
  | { kind: 'overflow-missing'; rowLabel: string }

async function harnessSaveTraitRemoveAvailable(page: Page): Promise<boolean> {
  const removeSave = page.getByRole('button', { name: /^Remove saving throw$/i })
  return removeSave.isVisible({ timeout: 2_000 }).catch(() => false)
}

async function scanTraitOverflowMenu(page: Page): Promise<{
  overflowLabels: string[]
  hasDelete: boolean
} | null> {
  const actions = await harnessAuthoredTraitActionsButton(page).catch(() => null)
  if (!actions) return null
  await safeScrollIntoFormView(page, actions)
  await actions.click()
  await page.waitForTimeout(400)
  const overflowLabels = await page
    .getByRole('menuitem')
    .allInnerTexts()
    .catch(() => [] as string[])
  const hasDelete = overflowLabels.some((label) => /delete trait/i.test(label))
  await page.keyboard.press('Escape').catch(() => undefined)
  return { overflowLabels, hasDelete }
}

async function scanHarnessTraitDeleteAffordance(
  page: Page,
): Promise<
  | { kind: 'delete-available' }
  | { kind: 'product-no-delete'; overflowLabels: string[] }
  | { kind: 'overflow-missing' }
> {
  await openTraitsTab(page)
  await waitForSaveSettled(page).catch(() => undefined)
  const nav = await traitsMasterDetailNav(page)
  const listRows = traitListRowButtons(nav)
  const count = await listRows.count()
  if (count === 0) return { kind: 'overflow-missing' }

  const indices: number[] = []
  if (
    harnessOverlayTraitListIndex !== undefined &&
    harnessOverlayTraitListIndex >= 0 &&
    harnessOverlayTraitListIndex < count
  ) {
    indices.push(harnessOverlayTraitListIndex)
  }
  if (count > 0 && !indices.includes(count - 1)) {
    indices.push(count - 1)
  }
  for (let i = count - 1; i >= 0; i -= 1) {
    if (!indices.includes(i)) indices.push(i)
  }

  let overlayNoDelete: { index: number; overflowLabels: string[] } | undefined

  for (const index of indices) {
    await listRows.nth(index).click({ timeout: 15_000 })
    if (await harnessSaveTraitRemoveAvailable(page)) {
      harnessOverlayTraitListIndex = index
      return { kind: 'delete-available' }
    }
    const menu = await scanTraitOverflowMenu(page)
    if (!menu) continue
    if (menu.hasDelete) {
      harnessOverlayTraitListIndex = index
      return { kind: 'delete-available' }
    }
    if (menu.overflowLabels.length > 0) {
      const rowText = await listRows
        .nth(index)
        .innerText()
        .catch(() => '')
      const overlayRow =
        rowText.includes(FORM_DIRTY_QA_TRAIT_ROW_NAME) || index === harnessOverlayTraitListIndex
      if (overlayRow && !overlayNoDelete) {
        overlayNoDelete = { index, overflowLabels: menu.overflowLabels }
      }
    }
  }

  if (overlayNoDelete) {
    harnessOverlayTraitListIndex = overlayNoDelete.index
    return { kind: 'product-no-delete', overflowLabels: overlayNoDelete.overflowLabels }
  }

  if (
    harnessOverlayTraitListIndex !== undefined &&
    harnessOverlayTraitListIndex >= 0 &&
    harnessOverlayTraitListIndex < count
  ) {
    await listRows.nth(harnessOverlayTraitListIndex).click({ timeout: 15_000 })
    if (await harnessSaveTraitRemoveAvailable(page)) {
      return { kind: 'delete-available' }
    }
    const menu = await scanTraitOverflowMenu(page)
    if (menu && !menu.hasDelete && menu.overflowLabels.length > 0) {
      return { kind: 'product-no-delete', overflowLabels: menu.overflowLabels }
    }
  }
  return { kind: 'overflow-missing' }
}

function traitDeleteAffordanceFromScan(
  scanned:
    | { kind: 'delete-available' }
    | { kind: 'product-no-delete'; overflowLabels: string[] }
    | { kind: 'overflow-missing' },
): TraitDeleteAffordance {
  const rowLabel = FORM_DIRTY_QA_TRAIT_ROW_NAME
  if (scanned.kind === 'delete-available') return scanned
  if (scanned.kind === 'product-no-delete') {
    return { kind: 'product-no-delete', overflowLabels: scanned.overflowLabels, rowLabel }
  }
  return { kind: 'overflow-missing', rowLabel }
}

export async function probeTraitDeleteAffordance(
  page: Page,
  recoverEditUrl?: string,
): Promise<TraitDeleteAffordance> {
  if (recoverEditUrl) {
    await hardReloadEdit(page, recoverEditUrl)
  }
  return traitDeleteAffordanceFromScan(await scanHarnessTraitDeleteAffordance(page))
}

async function clickTraitRowOverflowDelete(page: Page): Promise<void> {
  const rowLabel = FORM_DIRTY_QA_TRAIT_ROW_NAME
  await selectHarnessOverlayTraitRow(page)
  const removeSave = page.getByRole('button', { name: /^Remove saving throw$/i })
  if (await removeSave.isVisible({ timeout: 3_000 }).catch(() => false)) {
    await removeSave.click()
    await page.waitForTimeout(400)
    return
  }
  const actions = await harnessAuthoredTraitActionsButton(page).catch(() => null)
  if (!actions) {
    throw new Error(`overflow-missing: no Actions control for trait row "${rowLabel}"`)
  }
  await safeScrollIntoFormView(page, actions)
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

/** Surfaces validation chrome when save never entered the instrumented lifecycle path. */
export async function readSaveValidationDiagnostics(page: Page): Promise<string> {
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

export async function saveWithLifecycleCapture(page: Page): Promise<{
  records: FormSaveLifecycleAttemptRecord[]
  latest?: FormSaveLifecycleAttemptRecord
}> {
  await enableLifecycleProbe(page)
  const beforeLen = (await readLifecycleRecords(page)).length
  await clickSaveChanges(page)
  await waitForSaveSettled(page).catch(() => undefined)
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
