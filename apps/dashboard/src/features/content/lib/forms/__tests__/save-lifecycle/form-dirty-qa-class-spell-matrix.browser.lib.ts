/**
 * Playwright helpers for Form dirty validation QA — Class + Spell matrix (dev proxy only).
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { TABBED_FORM_SECTIONS_ARIA_LABEL } from '@rpg/ui/form'
import type { Page } from 'playwright'

import type { QaScenarioRow } from './form-dirty-qa-monster-matrix.browser.lib'
import {
  clearLifecycleRecords,
  enableLifecycleProbe,
  installLifecycleProbeInitScript,
  readFooterState,
  readLifecycleRecords,
  saveWithLifecycleCapture,
  summarizeLifecycle,
  waitForSaveSettled,
  clickPublishOnCreateRoute,
  saveDraftOnCreateRoute,
} from './form-dirty-qa-monster-matrix.browser.lib'
import {
  gotoContentEditFresh,
  tabPanelIdFromLabel,
  waitForContentFormCreateChrome,
  waitForFormTabPanelActive,
  waitForPostCreateEditChrome,
  waitForTabbedFormSections,
} from './form-dirty-qa-form-chrome.browser.lib'

export type { QaScenarioRow, QaScenarioStatus } from './form-dirty-qa-monster-matrix.browser.lib'
export {
  clearLifecycleRecords,
  enableLifecycleProbe,
  installLifecycleProbeInitScript,
  readFooterState,
  readLifecycleRecords,
  saveWithLifecycleCapture,
  summarizeLifecycle,
  clickDiscardChanges,
  clickSaveChanges,
  waitForSaveSettled,
  clickPublishOnCreateRoute,
  saveDraftOnCreateRoute,
} from './form-dirty-qa-monster-matrix.browser.lib'
export {
  gotoContentEditFresh,
  waitForContentFormCreateChrome,
  waitForPostCreateEditChrome,
} from './form-dirty-qa-form-chrome.browser.lib'

const REPO_TMP = join(process.cwd(), '../..', '.tmp/agent-workflow')

export type ClassSpellQaMatrixRunMeta = {
  dispatchId: string
  runId: string
  campaignId: string
  systemClassId: string
  systemSpellId: string
  homebrewClassId?: string
  homebrewSpellId?: string
  orphanIds?: Record<string, string>
  matrixAttempt?: number
  supersedesAttempts?: string
}

export function writeClassSpellQaMatrixArtifacts(input: {
  rows: QaScenarioRow[]
  meta: ClassSpellQaMatrixRunMeta
}): { jsonPath: string; bugLogPath: string } {
  mkdirSync(REPO_TMP, { recursive: true })
  const jsonPath = join(REPO_TMP, 'form-dirty-qa-class-spell-results.json')
  writeFileSync(jsonPath, JSON.stringify({ meta: input.meta, rows: input.rows }, null, 2), 'utf8')
  const bugLogPath = join(REPO_TMP, 'form-dirty-qa-bug-log-class-spell-20261217.md')
  writeFileSync(bugLogPath, renderClassSpellBugLog(input.meta, input.rows), 'utf8')
  return { jsonPath, bugLogPath }
}

function renderClassSpellBugLog(meta: ClassSpellQaMatrixRunMeta, rows: QaScenarioRow[]): string {
  const failCount = rows.filter((r) => r.status === 'fail').length
  const blockedCount = rows.filter((r) => r.status === 'blocked').length
  const lines: string[] = [
    '# Form dirty validation QA — Class + Spell slice',
    '',
    `- **Dispatch:** \`${meta.dispatchId}\``,
    `- **Run ID:** \`${meta.runId}\``,
    `- **Campaign:** \`${meta.campaignId}\``,
    `- **System class (Fighter):** \`${meta.systemClassId}\``,
    `- **System spell (Sacred Flame):** \`${meta.systemSpellId}\``,
    ...(meta.homebrewClassId ? [`- **Homebrew class:** \`${meta.homebrewClassId}\``] : []),
    ...(meta.homebrewSpellId ? [`- **Homebrew spell:** \`${meta.homebrewSpellId}\``] : []),
    ...(meta.orphanIds && Object.keys(meta.orphanIds).length > 0
      ? [`- **Orphan IDs:** \`${JSON.stringify(meta.orphanIds)}\``]
      : []),
    `- **Fail count:** ${failCount}`,
    `- **Blocked count:** ${blockedCount}`,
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
    `| homebrewClassId | \`${meta.homebrewClassId ?? '—'}\` |`,
    `| homebrewSpellId | \`${meta.homebrewSpellId ?? '—'}\` |`,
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

export function contentFormSurface(page: Page) {
  return page.locator('main [data-tab-panel][data-state="active"]').first()
}

function escapeRegExpLiteral(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export async function clickContentTab(page: Page, name: string): Promise<void> {
  await waitForContentEditChrome(page).catch(() => undefined)
  const sections = page.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL })
  await sections.waitFor({ state: 'visible', timeout: 60_000 })
  const tabId = tabPanelIdFromLabel(name)
  const byDataTrigger = sections.locator(`[data-tab-trigger="${tabId}"]`)
  const byRoleName = sections.getByRole('button', {
    name: new RegExp(`^${escapeRegExpLiteral(name)}`, 'i'),
  })
  const tab = (await byDataTrigger.count()) > 0 ? byDataTrigger.first() : byRoleName.first()
  await tab.waitFor({ state: 'visible', timeout: 30_000 })
  await tab.scrollIntoViewIfNeeded({ timeout: 15_000 }).catch(() => undefined)
  await tab.click({ timeout: 30_000 })
  await waitForFormTabPanelActive(page, name).catch(() => undefined)
}

export async function waitForContentEditChrome(page: Page): Promise<void> {
  await waitForTabbedFormSections(page)
}

/** Class edit shell — Features tab strip present (not generic tabbed-form only). */
export async function waitForClassEditChrome(page: Page): Promise<void> {
  await waitForTabbedFormSections(page)
  await page
    .getByRole('button', { name: /^Save changes$/i })
    .waitFor({ state: 'visible', timeout: 60_000 })
  const sections = page.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL })
  await sections.locator('[data-tab-trigger="features"]').waitFor({
    state: 'visible',
    timeout: 60_000,
  })
}

export async function waitForContentCreateChrome(page: Page): Promise<void> {
  await waitForContentFormCreateChrome(page)
}

export async function waitForContentPostCreateEditChrome(page: Page): Promise<void> {
  await waitForPostCreateEditChrome(page)
  await waitForContentEditChrome(page)
}

export async function hardReloadContentEdit(page: Page, editUrl: string): Promise<void> {
  await page.goto(editUrl, { waitUntil: 'domcontentloaded', timeout: 90_000 })
  await waitForContentEditChrome(page)
  await enableLifecycleProbe(page)
}

export async function navigateAwayInAppContent(
  page: Page,
  listUrl: string,
  linkNamePattern: RegExp,
): Promise<'dialog' | 'navigated'> {
  const listPath = new URL(listUrl).pathname
  const exactLink = page.locator(`a[href="${listPath}"]`).first()
  if (await exactLink.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await exactLink.click({ timeout: 15_000 })
  } else {
    await page.getByRole('link', { name: linkNamePattern }).first().click({ timeout: 15_000 })
  }
  await Promise.race([
    page.waitForURL((url) => !url.pathname.includes('/edit'), { timeout: 8_000 }),
    page
      .getByRole('dialog')
      .filter({ hasText: /Discard changes/i })
      .waitFor({ state: 'visible', timeout: 8_000 }),
  ]).catch(() => undefined)
  const dialog = page.getByRole('dialog').filter({ hasText: /Discard changes/i })
  if (await dialog.isVisible({ timeout: 500 }).catch(() => false)) return 'dialog'
  return 'navigated'
}

export async function navigateAwayAttemptContent(
  page: Page,
  listUrl: string,
  linkNamePattern: RegExp,
): Promise<'dialog' | 'navigated'> {
  const inApp = await navigateAwayInAppContent(page, listUrl, linkNamePattern).catch(() => null)
  if (inApp === 'dialog') return 'dialog'
  if (inApp === 'navigated' && !page.url().includes('/edit') && !page.url().includes('/new')) {
    return 'navigated'
  }
  await page
    .goto(listUrl, { waitUntil: 'domcontentloaded', timeout: 30_000 })
    .catch(() => undefined)
  const dialog = page.getByRole('dialog').filter({ hasText: /Discard changes/i })
  if (await dialog.isVisible({ timeout: 2_000 }).catch(() => false)) return 'dialog'
  return 'navigated'
}

function featuresTabScope(page: Page) {
  return page.locator('[data-tab-panel="features"]')
}

/** Stable identity for a class feature nav row across level-driven list reorder. */
export type ClassFeatureRowPin = {
  /** Display name from the editor Name field (unchanged when only level changes). */
  featureName: string
}

async function classFeaturesNavScope(page: Page) {
  await clickContentTab(page, 'Features')
  const panel = featuresTabScope(page)
  await panel.waitFor({ state: 'visible', timeout: 30_000 })
  const nav = panel.getByRole('navigation', { name: /^Features$/i })
  if (await nav.isVisible({ timeout: 5_000 }).catch(() => false)) {
    return nav
  }
  return panel
}

export async function selectFirstClassFeatureRow(page: Page): Promise<void> {
  const scope = await classFeaturesNavScope(page)
  await scope.getByRole('button').first().click({ timeout: 15_000 })
  await page.waitForTimeout(300)
}

export async function captureSelectedClassFeatureRowPin(page: Page): Promise<ClassFeatureRowPin> {
  const nameField = page.getByRole('textbox', { name: /^Name$/i })
  await nameField.waitFor({ state: 'visible', timeout: 20_000 })
  const featureName = (await nameField.inputValue()).trim()
  if (!featureName) {
    throw new Error('Cannot pin class feature row: Name field is empty')
  }
  return { featureName }
}

export async function pinFirstVisibleClassFeatureRow(page: Page): Promise<ClassFeatureRowPin> {
  await selectFirstClassFeatureRow(page)
  return captureSelectedClassFeatureRowPin(page)
}

export async function selectClassFeatureRow(page: Page, pin: ClassFeatureRowPin): Promise<void> {
  const scope = await classFeaturesNavScope(page)
  const pattern = new RegExp(escapeRegExpLiteral(pin.featureName), 'i')
  const rowButton = scope.getByRole('button', { name: pattern })
  await rowButton.waitFor({ state: 'visible', timeout: 20_000 })
  await rowButton.click({ timeout: 15_000 })
  await page.waitForTimeout(300)
}

export async function readVisibleFeatureLevel(page: Page): Promise<string> {
  const levelField = page.getByRole('combobox', { name: /^Level$/i }).first()
  await levelField.waitFor({ state: 'visible', timeout: 20_000 })
  return (await levelField.innerText()).trim()
}

async function setVisibleFeatureLevelCombobox(page: Page, levelLabel: string): Promise<string> {
  const levelField = page.getByRole('combobox', { name: /^Level$/i }).first()
  await levelField.waitFor({ state: 'visible', timeout: 20_000 })
  const before = (await levelField.innerText()).trim()
  await levelField.click()
  await page
    .getByRole('option', { name: new RegExp(`^${levelLabel}$`, 'i') })
    .click({ timeout: 10_000 })
  await page.waitForTimeout(200)
  return before
}

export type ChangeFeatureLevelForRowOptions = {
  pin: ClassFeatureRowPin
  /** When set, assert the level combobox shows this value after the change. */
  expectLevelAfter?: string
}

export async function changeFeatureLevelForRow(
  page: Page,
  levelLabel: string,
  options: ChangeFeatureLevelForRowOptions,
): Promise<string> {
  await selectClassFeatureRow(page, options.pin)
  const before = await setVisibleFeatureLevelCombobox(page, levelLabel)
  if (options.expectLevelAfter !== undefined) {
    const after = await readVisibleFeatureLevel(page)
    if (!new RegExp(`^${escapeRegExpLiteral(options.expectLevelAfter)}$`, 'i').test(after)) {
      throw new Error(
        `Feature "${options.pin.featureName}" level expected ${options.expectLevelAfter} after change, got "${after}"`,
      )
    }
  }
  return before
}

/** Changes level on the first nav row — list order may change after save; prefer {@link changeFeatureLevelForRow} when reverting. */
export async function changeVisibleFeatureLevel(page: Page, levelLabel: string): Promise<string> {
  await selectFirstClassFeatureRow(page)
  return setVisibleFeatureLevelCombobox(page, levelLabel)
}

export async function addClassFeatureRow(page: Page): Promise<void> {
  await clickContentTab(page, 'Features')
  const panel = featuresTabScope(page)
  const navAdd = panel
    .getByRole('navigation', { name: /^Features$/i })
    .getByRole('button', { name: /^Add$/i })
  const panelAdd = panel.getByRole('button', { name: /^Add$/i }).first()
  if (await navAdd.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await navAdd.click({ timeout: 15_000 })
  } else {
    await panelAdd.click({ timeout: 15_000 })
  }
  await page.waitForTimeout(400)
}

export async function deleteSelectedClassFeature(page: Page): Promise<void> {
  const actions = page.getByRole('button', { name: /Actions for /i }).last()
  await actions.waitFor({ state: 'visible', timeout: 15_000 })
  await actions.click()
  const deleteItem = page.getByRole('menuitem', { name: /Delete feature/i })
  if (await deleteItem.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await deleteItem.click()
    const confirm = page.getByRole('alertdialog').filter({ hasText: /Delete feature/i })
    if (await confirm.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await confirm.getByRole('button', { name: /^Delete$/i }).click()
    }
  }
  await page.waitForTimeout(300)
}

export async function togglePrimaryAbilityChip(page: Page): Promise<void> {
  await clickContentTab(page, 'Basics')
  const chip = contentFormSurface(page).getByRole('checkbox').first()
  await chip.scrollIntoViewIfNeeded({ timeout: 15_000 })
  await chip.click({ timeout: 15_000 })
  await page.waitForTimeout(200)
}

export async function toggleHasSpellcasting(page: Page): Promise<boolean> {
  await clickContentTab(page, 'Spellcasting')
  const sw = contentFormSurface(page)
    .getByRole('switch', { name: /spellcasting/i })
    .first()
  if (!(await sw.isVisible({ timeout: 8_000 }).catch(() => false))) return false
  await sw.click()
  await page.waitForTimeout(300)
  return true
}

export async function openCampaignAvailabilityInline(page: Page): Promise<boolean> {
  const btn = page.getByRole('button', { name: /^Campaign availability$/i }).first()
  if (!(await btn.isVisible({ timeout: 8_000 }).catch(() => false))) return false
  await btn.click()
  const dialog = page.getByRole('dialog', { name: 'Campaign availability' })
  if (await dialog.isVisible({ timeout: 3_000 }).catch(() => false)) {
    return true
  }
  return page
    .getByRole('group', { name: /Campaign availability/i })
    .isVisible({ timeout: 5_000 })
    .catch(() => false)
}

export async function setCampaignAvailabilityRestricted(page: Page): Promise<void> {
  await openCampaignAvailabilityInline(page)
  const hidden = page.getByRole('radio', { name: /Hidden from players/i })
  if (await hidden.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await hidden.click()
  } else {
    const inactive = page.getByRole('radio', { name: /Inactive/i })
    if (await inactive.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await inactive.click()
    }
  }
  const done = page.getByRole('button', { name: /^Done$/i })
  if (await done.isVisible({ timeout: 2_000 }).catch(() => false)) {
    await done.click()
  }
  await page.keyboard.press('Escape').catch(() => undefined)
  await page.waitForTimeout(300)
}

export async function openSpellResolutionTab(page: Page): Promise<void> {
  await clickContentTab(page, 'Resolution')
  await page.locator('[data-tab-panel="resolution"]').waitFor({ state: 'visible', timeout: 60_000 })
}

export async function changeSavingThrowAbility(page: Page, optionLabel: string): Promise<string> {
  await openSpellResolutionTab(page)
  const field = page.getByRole('combobox', { name: /^Saving throw$/i })
  await field.waitFor({ state: 'visible', timeout: 30_000 })
  const before = (await field.innerText()).trim()
  await field.click()
  await page.getByRole('option', { name: new RegExp(optionLabel, 'i') }).click({ timeout: 10_000 })
  await page.waitForTimeout(200)
  return before
}

export async function toggleSpellComponent(page: Page, name: RegExp): Promise<void> {
  await clickContentTab(page, 'Casting')
  const panel = page.locator('[data-tab-panel="casting"]')
  await panel.waitFor({ state: 'visible', timeout: 30_000 })
  const switchControl = panel.getByRole('switch', { name }).first()
  const checkboxControl = panel.getByRole('checkbox', { name }).first()
  const target = (await switchControl.isVisible({ timeout: 3_000 }).catch(() => false))
    ? switchControl
    : checkboxControl
  await target.scrollIntoViewIfNeeded({ timeout: 15_000 })
  await target.click({ timeout: 15_000 })
  await page.waitForTimeout(200)
}

export async function addSpellResolutionEffect(page: Page): Promise<void> {
  await openSpellResolutionTab(page)
  const add = page
    .locator('[data-tab-panel="resolution"]')
    .getByRole('button', { name: /^Add effect$/i })
    .first()
  await add.scrollIntoViewIfNeeded({ timeout: 15_000 })
  await add.click({ timeout: 15_000 })
  await page.waitForTimeout(400)
}

export async function removeLastSpellEffect(page: Page): Promise<void> {
  const remove = page
    .locator('[data-tab-panel="resolution"]')
    .getByRole('button', { name: /Remove effect|Delete effect/i })
    .last()
  if (await remove.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await remove.click()
    await page.waitForTimeout(300)
  }
}

export async function selectFirstSubclassPanel(page: Page): Promise<boolean> {
  await clickContentTab(page, 'Subclasses')
  const nav = page.getByRole('navigation', { name: /^Subclasses$/i })
  if (!(await nav.isVisible({ timeout: 10_000 }).catch(() => false))) return false
  const row = nav.getByRole('button').first()
  if (!(await row.isVisible({ timeout: 5_000 }).catch(() => false))) return false
  await row.click({ timeout: 15_000 })
  await page.waitForTimeout(500)
  return true
}

export function isFooterClean(state: Awaited<ReturnType<typeof readFooterState>>): boolean {
  return state.saveDisabled && state.discardDisabled
}
