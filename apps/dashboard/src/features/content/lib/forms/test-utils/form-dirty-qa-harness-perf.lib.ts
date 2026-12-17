/**
 * Lightweight timing for Form dirty QA harness runs (dev proxy only).
 */
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import type { Page } from 'playwright'

const REPO_TMP = join(process.cwd(), '../..', '.tmp/agent-workflow')

export type FormDirtyQaPerfEntry = {
  op: string
  ms: number
  detail?: string
}

export class FormDirtyQaPerfCollector {
  private entries: FormDirtyQaPerfEntry[] = []
  private timeoutMsAcc = 0
  private timeoutCount = 0

  async time<T>(op: string, fn: () => Promise<T>, detail?: string): Promise<T> {
    const start = performance.now()
    try {
      return await fn()
    } finally {
      this.entries.push({ op, ms: performance.now() - start, detail })
    }
  }

  record(op: string, ms: number, detail?: string): void {
    this.entries.push({ op, ms, detail })
  }

  recordTimeout(ms: number, detail?: string): void {
    this.timeoutMsAcc += ms
    this.timeoutCount += 1
    this.entries.push({ op: 'waitForTimeout', ms, detail })
  }

  get entriesSnapshot(): FormDirtyQaPerfEntry[] {
    return [...this.entries]
  }

  summarizeTopBottlenecks(limit = 12): FormDirtyQaPerfEntry[] {
    return [...this.entries].sort((a, b) => b.ms - a.ms).slice(0, limit)
  }

  totalMs(): number {
    return this.entries.reduce((sum, e) => sum + e.ms, 0)
  }

  timeoutSummary(): { count: number; totalMs: number } {
    return { count: this.timeoutCount, totalMs: this.timeoutMsAcc }
  }
}

export async function timedPageGoto(
  perf: FormDirtyQaPerfCollector,
  page: Page,
  url: string,
  options: { waitUntil?: 'domcontentloaded' | 'networkidle'; timeout?: number; label?: string },
): Promise<void> {
  const waitUntil = options.waitUntil ?? 'domcontentloaded'
  const short = new URL(url).pathname.split('/').slice(-3).join('/')
  await perf.time(
    `page.goto (${waitUntil})`,
    () =>
      page.goto(url, {
        waitUntil,
        timeout: options.timeout ?? 90_000,
      }),
    options.label ?? short,
  )
}

export function writeFormDirtyQaHarnessPerfReport(input: {
  reportFileName: string
  collector: FormDirtyQaPerfCollector
  meta: Record<string, string | number | boolean | undefined>
  notes?: string[]
}): string {
  mkdirSync(REPO_TMP, { recursive: true })
  const path = join(REPO_TMP, input.reportFileName)
  const top = input.collector.summarizeTopBottlenecks()
  const timeout = input.collector.timeoutSummary()
  const lines: string[] = [
    '# Form dirty QA harness — performance notes',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    '## Run meta',
    '',
  ]
  for (const [k, v] of Object.entries(input.meta)) {
    if (v !== undefined) lines.push(`- **${k}:** ${v}`)
  }
  lines.push(
    '',
    `## Totals`,
    '',
    `- **Instrumented ops:** ${input.collector.entriesSnapshot.length}`,
    `- **Summed instrumented time (s):** ${(input.collector.totalMs() / 1000).toFixed(1)}`,
    `- **waitForTimeout calls:** ${timeout.count} (${(timeout.totalMs / 1000).toFixed(1)} s fixed sleep)`,
    '',
    '## Top bottlenecks (instrumented)',
    '',
    '| op | seconds | detail |',
    '| --- | ---: | --- |',
  )
  for (const row of top) {
    lines.push(`| ${row.op} | ${(row.ms / 1000).toFixed(2)} | ${row.detail ?? '—'} |`)
  }
  if (input.notes && input.notes.length > 0) {
    lines.push('', '## Manual / estimated audit', '')
    for (const note of input.notes) {
      lines.push(`- ${note}`)
    }
  }
  const body = `${lines.join('\n')}\n`
  try {
    appendFileSync(path, body, 'utf8')
  } catch {
    writeFileSync(path, body, 'utf8')
  }
  return path
}
