/**
 * Artifacts writer for validation coordination scenarios X8–X12 (dev proxy QA).
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { QaScenarioRow } from './form-dirty-qa-monster-matrix.browser.lib'

const REPO_TMP = join(process.cwd(), '../..', '.tmp/agent-workflow')

export type CoordinationQaRunMeta = {
  dispatchId: string
  runId: string
  campaignId: string
  families: string[]
  x13VitestNote?: string
}

export function writeCoordinationQaArtifacts(input: {
  rows: QaScenarioRow[]
  meta: CoordinationQaRunMeta
}): { jsonPath: string; bugLogPath: string } {
  mkdirSync(REPO_TMP, { recursive: true })
  const jsonPath = join(REPO_TMP, 'form-dirty-qa-coordination-results.json')
  const bugLogPath = join(REPO_TMP, 'form-dirty-qa-bug-log-coordination-20261217.md')
  writeFileSync(jsonPath, JSON.stringify({ meta: input.meta, rows: input.rows }, null, 2), 'utf8')
  writeFileSync(bugLogPath, renderCoordinationBugLog(input.meta, input.rows), 'utf8')
  return { jsonPath, bugLogPath }
}

function renderCoordinationBugLog(meta: CoordinationQaRunMeta, rows: QaScenarioRow[]): string {
  const failCount = rows.filter((r) => r.status === 'fail').length
  const blockedCount = rows.filter((r) => r.status === 'blocked').length
  const lines: string[] = [
    '# Form dirty validation QA — Validation coordination (X8–X12)',
    '',
    `- **Dispatch:** \`${meta.dispatchId}\``,
    `- **Run ID:** \`${meta.runId}\``,
    `- **Campaign:** \`${meta.campaignId}\``,
    `- **Pilot families:** ${meta.families.map((f) => `\`${f}\``).join(', ')}`,
    `- **Fail count:** ${failCount}`,
    `- **Blocked count:** ${blockedCount}`,
    ...(meta.x13VitestNote ? [`- **X13 (Vitest):** ${meta.x13VitestNote}`] : []),
    '',
    '**Footer convention:** clean ⇒ both `Save changes` and `Discard changes` disabled.',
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
