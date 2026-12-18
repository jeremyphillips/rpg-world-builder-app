import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

import type { FormDirtyQaCreatedFixtures } from './form-dirty-qa-fixtures.lib'
import { FORM_DIRTY_QA_SYSTEM_RECORD_IDS } from '../form-validation-proxy.harness.lib'

const NOTES_DIR = join(process.cwd(), '../..', '.tmp/agent-workflow')
const NOTES_FILE = join(NOTES_DIR, 'form-dirty-validation-qa-harness.md')

/** Appends a gitignored run snapshot for the Form dirty validation QA matrix. */
export function appendFormDirtyQaHarnessNotes(input: {
  fixtures: FormDirtyQaCreatedFixtures
  orphanIds?: FormDirtyQaCreatedFixtures['orphanIds']
}): void {
  mkdirSync(NOTES_DIR, { recursive: true })
  const lines = [
    '',
    `## Run ${input.fixtures.runId}`,
    '',
    `- campaignId: \`${input.fixtures.campaignId}\``,
    `- system monster: \`${FORM_DIRTY_QA_SYSTEM_RECORD_IDS.monster}\``,
    `- system class: \`${FORM_DIRTY_QA_SYSTEM_RECORD_IDS.class}\``,
    `- system spell: \`${FORM_DIRTY_QA_SYSTEM_RECORD_IDS.spell}\``,
  ]
  if (input.fixtures.monsterId) lines.push(`- homebrew monster: \`${input.fixtures.monsterId}\``)
  if (input.fixtures.classId) lines.push(`- homebrew class: \`${input.fixtures.classId}\``)
  if (input.fixtures.spellId) lines.push(`- homebrew spell: \`${input.fixtures.spellId}\``)
  if (input.orphanIds && Object.keys(input.orphanIds).length > 0) {
    lines.push(`- orphan ids: \`${JSON.stringify(input.orphanIds)}\``)
  }
  appendFileSync(NOTES_FILE, `${lines.join('\n')}\n`, 'utf8')
}
