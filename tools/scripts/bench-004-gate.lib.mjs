import { execSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

import {
  aggregateVitestExecutionTotals,
  classifyAffectedGateOutcome,
  listFailedTasksFromTurboLog,
  listFailedTasksFromTurboOutput,
  parseRunningPackageCount,
} from './affected-test-gate.lib.mjs'

export const BENCH_004_GATE_PROFILE = 'bench-004'

export const BENCH_004_PACKAGES = ['@rpg/contracts', '@rpg/api', '@rpg/dashboard']

/** @type {Record<string, readonly string[]>} */
export const BENCH_004_EXPECTED_PROJECTS = {
  '@rpg/contracts': ['default'],
  '@rpg/api': ['api:unit', 'api:integration'],
  '@rpg/dashboard': ['dashboard:node', 'dashboard:jsdom'],
}

/**
 * @param {string} repoRoot
 */
export function readGitProvenance(repoRoot) {
  const cwd = { cwd: repoRoot, encoding: 'utf8' }
  /** @type {string} */
  let sha = 'unknown'
  let dirty = false
  let dirtyNote = 'clean'

  try {
    sha = execSync('git rev-parse HEAD', cwd).trim()
    const status = execSync('git status --porcelain', cwd).trim()
    dirty = status.length > 0
    dirtyNote = dirty ? 'working tree has uncommitted changes' : 'clean'
  } catch {
    dirtyNote = 'git metadata unavailable'
  }

  return { sha, dirty, dirtyNote }
}

/**
 * @param {Date} [now]
 */
export function createBench004RunId(now = new Date()) {
  return now
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z')
}

/**
 * @param {{
 *   repoRoot: string
 *   runId: string
 *   command: string
 *   output: string
 *   logContents?: string
 *   turboExitCode: number | null
 *   force: boolean
 * }} input
 */
export function buildBench004CoverageRecord(input) {
  const logContents = input.logContents ?? ''
  const combined = `${input.output}\n${logContents}`
  const failedTasksFromLog = logContents ? listFailedTasksFromTurboLog(logContents) : []
  const failedTasks =
    failedTasksFromLog.length > 0
      ? failedTasksFromLog
      : listFailedTasksFromTurboOutput(input.output)

  const packageCount = parseRunningPackageCount(combined)
  const testTotals = aggregateVitestExecutionTotals(combined)
  const git = readGitProvenance(input.repoRoot)

  const { outcome } = classifyAffectedGateOutcome({
    turboExitCode: input.turboExitCode,
    failedTasks,
    packageCount,
    testTotals,
    requirePackageVerification: true,
    requireMeaningfulTests: true,
    allowEmptyAffected: false,
  })

  /** @type {Record<string, string[]>} */
  const projects = {}
  for (const pkg of BENCH_004_PACKAGES) {
    projects[pkg] = [...BENCH_004_EXPECTED_PROJECTS[pkg]]
  }

  return {
    schemaVersion: 1,
    profile: BENCH_004_GATE_PROFILE,
    runId: input.runId,
    command: input.command,
    force: input.force,
    git,
    packages: [...BENCH_004_PACKAGES],
    packageCount,
    projects,
    testTotals,
    failedTasks,
    vacuous: false,
    outcome,
  }
}

/**
 * @param {string} repoRoot
 * @param {ReturnType<typeof buildBench004CoverageRecord>} record
 * @returns {string}
 */
export function writeBench004CoverageJson(repoRoot, record) {
  const dir = resolve(repoRoot, '.tmp/agent-workflow')
  mkdirSync(dir, { recursive: true })
  const path = resolve(dir, `bench-004-gate-coverage-${record.runId}.json`)
  writeFileSync(path, `${JSON.stringify(record, null, 2)}\n`, 'utf8')
  return path
}

/**
 * @param {string} repoRoot
 * @param {{ force?: boolean }} [options]
 */
export function buildBench004TurboCommand(repoRoot, options = {}) {
  const args = [
    'exec',
    'turbo',
    'run',
    'test',
    '--continue=always',
    '--concurrency=2',
    ...BENCH_004_PACKAGES.flatMap((pkg) => ['--filter', pkg]),
  ]
  if (options.force !== false) {
    args.push('--force')
  }
  return {
    command: `pnpm ${args.join(' ')}`,
    args,
    cwd: repoRoot,
  }
}
