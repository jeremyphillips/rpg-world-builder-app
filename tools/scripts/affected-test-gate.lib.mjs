/**
 * Helpers for affected Turbo test gates (pre-push) and diagnostics (collect).
 */

/** @typedef {'verified_empty_scope' | 'required_scope_empty' | 'required_no_tests_executed' | 'verification_failed' | 'verification_passed'} AffectedGateOutcome */

/** @typedef {{ files: number; tests: number; passed: number; failed: number; skipped: number }} VitestExecutionTotals */

const ANSI_PATTERN = /\u001b\[[0-9;]*m/g

/**
 * @param {string} text
 */
export function stripAnsi(text) {
  return text.replace(ANSI_PATTERN, '')
}

/**
 * @param {number | null | undefined} turboExitCode
 * @param {readonly string[]} failedTasks
 */
export function resolveAffectedGateExitCode(turboExitCode, failedTasks) {
  if (failedTasks.length > 0) {
    return turboExitCode && turboExitCode !== 0 ? turboExitCode : 1
  }
  return turboExitCode === 0 ? 0 : (turboExitCode ?? 1)
}

/**
 * Gate integrity profile for `run-affected-tests.mjs`.
 *
 * @param {'gate' | 'collect'} mode
 * @param {NodeJS.ProcessEnv} [env]
 */
export function resolveAffectedGateIntegrityOptions(mode, env = process.env) {
  const allowEmptyAffected = env.GATE_ALLOW_EMPTY_AFFECTED === '1'
  const requirePackageVerification = mode === 'gate'
  const requireMeaningfulTests = mode === 'gate' && env.GATE_REQUIRE_MEANINGFUL_TESTS !== '0'

  return {
    allowEmptyAffected,
    requirePackageVerification,
    requireMeaningfulTests,
  }
}

/**
 * @param {string} haystack
 * @returns {number | null}
 */
export function parseRunningPackageCount(haystack) {
  const text = stripAnsi(haystack)
  const patterns = [/Running test in (\d+) packages?\b/i, /Packages in scope:\s*(\d+)\s+package/i]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      return Number(match[1])
    }
  }
  return null
}

/**
 * @param {string} line
 * @returns {VitestExecutionTotals | null}
 */
export function parseVitestTestsSummaryLine(line) {
  const cleaned = stripAnsi(line).trim()
  if (!/^Tests\s+/i.test(cleaned)) {
    return null
  }

  if (/no tests/i.test(cleaned)) {
    return { files: 0, tests: 0, passed: 0, failed: 0, skipped: 0 }
  }

  let passed = 0
  let failed = 0
  let skipped = 0
  let total = 0

  const totalMatch = cleaned.match(/\((\d+)\)\s*$/)
  if (totalMatch) {
    total = Number(totalMatch[1])
  }

  const passedMatch = cleaned.match(/(\d+)\s+passed\b/i)
  if (passedMatch) {
    passed = Number(passedMatch[1])
  }
  const failedMatch = cleaned.match(/(\d+)\s+failed\b/i)
  if (failedMatch) {
    failed = Number(failedMatch[1])
  }
  const skippedMatch = cleaned.match(/(\d+)\s+skipped\b/i)
  if (skippedMatch) {
    skipped = Number(skippedMatch[1])
  }

  if (total === 0 && passed + failed + skipped > 0) {
    total = passed + failed + skipped
  }

  return { files: 0, tests: total, passed, failed, skipped }
}

/**
 * @param {string} line
 * @returns {string | null}
 */
export function extractVitestSummaryFragment(line) {
  const cleaned = stripAnsi(line).trim()
  const testsMatch = cleaned.match(/\bTests\s+.+$/i)
  if (testsMatch) {
    return testsMatch[0]
  }
  const filesMatch = cleaned.match(/\bTest Files\s+.+$/i)
  if (filesMatch) {
    return filesMatch[0]
  }
  return null
}

/**
 * @param {string} haystack
 * @returns {VitestExecutionTotals}
 */
export function aggregateVitestExecutionTotals(haystack) {
  /** @type {VitestExecutionTotals} */
  const totals = { files: 0, tests: 0, passed: 0, failed: 0, skipped: 0 }
  const text = stripAnsi(haystack)

  for (const line of text.split('\n')) {
    const fragment = extractVitestSummaryFragment(line)
    if (!fragment) {
      continue
    }

    if (/^Test Files\s+/i.test(fragment)) {
      const fileTotals = parseVitestTestsSummaryLine(
        `Tests ${fragment.replace(/^Test Files\s+/i, '')}`,
      )
      if (fileTotals) {
        totals.files += fileTotals.tests
      }
      continue
    }

    const lineTotals = parseVitestTestsSummaryLine(fragment)
    if (lineTotals) {
      totals.tests += lineTotals.tests
      totals.passed += lineTotals.passed
      totals.failed += lineTotals.failed
      totals.skipped += lineTotals.skipped
    }
  }

  return totals
}

/**
 * @param {VitestExecutionTotals} totals
 */
export function hasMeaningfulTestExecution(totals) {
  return totals.tests > 0 || totals.failed > 0
}

/**
 * Turbo suppresses Vitest summaries on cache hits; all-cached success still
 * implies a prior verified test run for the same task inputs.
 *
 * @param {string} haystack
 */
export function isFullTurboCacheHitVerified(haystack) {
  const text = stripAnsi(haystack)
  const tasksMatch = text.match(/Tasks:\s+(\d+)\s+successful,\s+\1\s+total/)
  const cacheMatch = text.match(/Cached:\s+(\d+)\s+cached,\s+(\d+)\s+total/)
  if (!tasksMatch || !cacheMatch) {
    return false
  }
  const successful = Number(tasksMatch[1])
  const cached = Number(cacheMatch[1])
  const total = Number(cacheMatch[2])
  return successful > 0 && successful === total && cached === total
}

/**
 * @param {{
 *   turboExitCode: number | null | undefined
 *   failedTasks: readonly string[]
 *   packageCount: number | null
 *   testTotals: VitestExecutionTotals
 *   requirePackageVerification: boolean
 *   requireMeaningfulTests: boolean
 *   allowEmptyAffected: boolean
 * }} input
 * @returns {{ outcome: AffectedGateOutcome; exitCode: number }}
 */
export function classifyAffectedGateOutcome(input) {
  const {
    turboExitCode,
    failedTasks,
    packageCount,
    testTotals,
    fullTurboCacheVerified = false,
    requirePackageVerification,
    requireMeaningfulTests,
    allowEmptyAffected,
  } = input

  if (failedTasks.length > 0) {
    return {
      outcome: 'verification_failed',
      exitCode: resolveAffectedGateExitCode(turboExitCode, failedTasks),
    }
  }

  const emptyScope = packageCount === 0

  if (emptyScope) {
    if (requirePackageVerification && !allowEmptyAffected) {
      return { outcome: 'required_scope_empty', exitCode: 1 }
    }
    return { outcome: 'verified_empty_scope', exitCode: 0 }
  }

  if (requireMeaningfulTests && packageCount !== null && packageCount > 0) {
    if (!hasMeaningfulTestExecution(testTotals) && !fullTurboCacheVerified) {
      return { outcome: 'required_no_tests_executed', exitCode: 1 }
    }
  }

  if (turboExitCode !== 0 && turboExitCode != null) {
    return { outcome: 'verification_failed', exitCode: turboExitCode }
  }

  return { outcome: 'verification_passed', exitCode: 0 }
}

/**
 * @param {{
 *   outcome: AffectedGateOutcome
 *   failedTasks?: readonly string[]
 *   packageCount?: number | null
 *   testTotals?: VitestExecutionTotals
 * }} params
 */
export function formatAffectedGateSummary(params) {
  const failedTasks = params.failedTasks ?? []
  const packageCount = params.packageCount ?? null
  const testTotals = params.testTotals ?? {
    files: 0,
    tests: 0,
    passed: 0,
    failed: 0,
    skipped: 0,
  }

  switch (params.outcome) {
    case 'verified_empty_scope':
      return [
        'Affected validation: verified empty scope.',
        packageCount === 0
          ? 'Turbo selected zero packages; package verification was not required.'
          : 'No packages were scheduled; no tests were required for this run.',
      ].join('\n')
    case 'required_scope_empty':
      return [
        'Affected validation failed: required scope selected zero packages.',
        'Set GATE_ALLOW_EMPTY_AFFECTED=1 only for documented CI-only escapes.',
      ].join('\n')
    case 'required_no_tests_executed':
      return [
        'Affected validation failed: tasks ran but zero meaningful tests executed.',
        `Packages in scope: ${packageCount ?? 'unknown'}; Vitest tests counted: ${testTotals.tests}.`,
      ].join('\n')
    case 'verification_failed': {
      const lines = ['Affected validation failed:']
      for (const task of failedTasks) {
        lines.push(`- ${task}`)
      }
      if (failedTasks.length === 0) {
        lines.push('- Turbo reported a nonzero exit without a parsed failed task list.')
      }
      return lines.join('\n')
    }
    case 'verification_passed':
      return 'Affected validation passed.'
    default:
      return 'Affected validation finished with an unknown outcome.'
  }
}

/**
 * @param {readonly string[]} failedTasks
 * @deprecated Use {@link formatAffectedGateSummary} with a classified outcome.
 */
export function formatAffectedValidationSummary(failedTasks) {
  if (failedTasks.length === 0) {
    return formatAffectedGateSummary({ outcome: 'verification_passed' })
  }
  return formatAffectedGateSummary({ outcome: 'verification_failed', failedTasks })
}

/**
 * Turbo `--log-file` writes a JSON array with comma-separated entries (not strict JSON).
 *
 * @param {string} logContents
 * @returns {Array<{ source?: string; level?: string; text?: string }>}
 */
export function parseTurboStructuredLog(logContents) {
  const trimmed = logContents.trim()
  if (!trimmed) {
    return []
  }

  const normalized = trimmed.replace(/\[\s*\n/, '[').replace(/\n\s*\]$/, ']')
  try {
    const parsed = JSON.parse(normalized)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/**
 * @param {string} logContents
 * @returns {string}
 */
export function concatTurboLogText(logContents) {
  return parseTurboStructuredLog(logContents)
    .map((event) => event.text ?? '')
    .join('\n')
}

/**
 * @param {string} output
 * @param {string} [logContents]
 */
export function extractGateRunTelemetry(output, logContents = '') {
  const combined = `${output}\n${concatTurboLogText(logContents)}`
  return {
    packageCount: parseRunningPackageCount(combined),
    testTotals: aggregateVitestExecutionTotals(combined),
    fullTurboCacheVerified: isFullTurboCacheHitVerified(combined),
  }
}

/**
 * @param {string} logContents
 * @returns {string[]}
 */
export function listFailedTasksFromTurboLog(logContents) {
  const failed = new Set()

  for (const event of parseTurboStructuredLog(logContents)) {
    if (event.source !== 'turbo' || !event.text) {
      continue
    }

    if (event.level === 'info' && event.text.startsWith('Failed:')) {
      const taskList = event.text.replace(/^Failed:\s*/, '')
      for (const task of taskList.split(',')) {
        const normalized = task.trim()
        if (normalized) {
          failed.add(normalized)
        }
      }
      continue
    }

    if (event.level === 'error') {
      const match = event.text.match(/^(@[^:\s]+#\S+):/)
      if (match) {
        failed.add(match[1])
      }
    }
  }

  return [...failed].sort()
}

/**
 * Fallback when structured log is missing or incomplete.
 *
 * @param {string} output
 * @returns {string[]}
 */
export function listFailedTasksFromTurboOutput(output) {
  const failed = new Set()
  for (const line of output.split('\n')) {
    const failedLine = line.match(/^Failed:\s+(.+)$/)
    if (failedLine) {
      for (const task of failedLine[1].split(',')) {
        const normalized = task.trim()
        if (normalized) {
          failed.add(normalized)
        }
      }
    }
  }
  return [...failed].sort()
}
