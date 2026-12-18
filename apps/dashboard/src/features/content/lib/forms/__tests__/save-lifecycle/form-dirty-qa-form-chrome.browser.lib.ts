/**
 * Shared create/edit chrome waits for Form dirty QA browser matrices.
 */
import { TABBED_FORM_SECTIONS_ARIA_LABEL } from '@rpg/ui/form'
import type { Page } from 'playwright'

import { FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY } from '../../save-diagnostics/form-save-lifecycle.types'

const TAB_LABEL_TO_PANEL_ID: Record<string, string> = {
  basics: 'basics',
  identity: 'identity',
  statistics: 'statistics',
  traits: 'traits',
  actions: 'actions',
  features: 'features',
  spellcasting: 'spellcasting',
  proficiencies: 'proficiencies',
  subclasses: 'subclasses',
  casting: 'casting',
  resolution: 'resolution',
  'character creation': 'characterCreation',
}

export function tabPanelIdFromLabel(tabLabel: string): string {
  const key = tabLabel.trim().toLowerCase()
  return TAB_LABEL_TO_PANEL_ID[key] ?? key.replace(/\s+/g, '')
}

export async function waitForTabbedFormSections(page: Page, timeoutMs = 90_000): Promise<void> {
  await page.getByRole('group', { name: TABBED_FORM_SECTIONS_ARIA_LABEL }).waitFor({
    state: 'visible',
    timeout: timeoutMs,
  })
  await page
    .getByRole('textbox', { name: 'Name' })
    .waitFor({ state: 'visible', timeout: timeoutMs })
}

/** `/new` routes — Save draft and/or Publish visible. */
export async function waitForContentFormCreateChrome(page: Page): Promise<void> {
  await waitForTabbedFormSections(page)
  const saveDraft = page.getByRole('button', { name: /^Save draft$/i })
  const publish = page.getByRole('button', { name: /^Publish$/i })
  await Promise.race([
    saveDraft.waitFor({ state: 'visible', timeout: 90_000 }),
    publish.waitFor({ state: 'visible', timeout: 90_000 }),
  ])
}

/** Post–Save draft / Publish — edit shell with Save changes. */
export async function waitForPostCreateEditChrome(page: Page): Promise<void> {
  const saveChanges = page.getByRole('button', { name: /^Save changes$/i })
  const deadline = Date.now() + 120_000
  while (Date.now() < deadline) {
    const onEditRoute = /\/(monsters|classes|spells)\/[^/]+\/edit/.test(page.url())
    const saveVisible = await saveChanges.isVisible().catch(() => false)
    if (onEditRoute && !saveVisible) {
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 }).catch(() => undefined)
      await waitForTabbedFormSections(page, 30_000).catch(() => undefined)
    }
    if (saveVisible && onEditRoute) {
      await waitForTabbedFormSections(page)
      return
    }
    if (saveVisible) {
      await waitForTabbedFormSections(page)
      return
    }
    await page.waitForLoadState('domcontentloaded', { timeout: 2_000 }).catch(() => undefined)
  }
  throw new Error(
    `post-create edit chrome timeout (url=${page.url()}, saveChangesVisible=${await saveChanges.isVisible().catch(() => false)})`,
  )
}

export async function waitForFormTabPanelActive(
  page: Page,
  tabLabel: string,
  timeoutMs = 30_000,
): Promise<void> {
  const panelId = tabPanelIdFromLabel(tabLabel)
  await page
    .locator(`[data-tab-panel="${panelId}"][data-state="active"]`)
    .waitFor({ state: 'visible', timeout: timeoutMs })
}

export async function gotoContentEditFresh(page: Page, editUrl: string): Promise<void> {
  await page.goto(editUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 })
  await waitForTabbedFormSections(page)
  await page.evaluate((enabledKey) => {
    const win = window as unknown as Record<string, unknown>
    win[enabledKey] = true
    const lifecycle = win.__FORM_SAVE_LIFECYCLE__ as { enable?: () => void } | undefined
    lifecycle?.enable?.()
  }, FORM_SAVE_LIFECYCLE_ENABLED_WINDOW_KEY)
}
