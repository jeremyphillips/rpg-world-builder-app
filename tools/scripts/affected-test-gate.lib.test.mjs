import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import {
  aggregateVitestExecutionTotals,
  classifyAffectedGateOutcome,
  extractGateRunTelemetry,
  formatAffectedGateSummary,
  formatAffectedValidationSummary,
  listFailedTasksFromTurboLog,
  listFailedTasksFromTurboOutput,
  parseRunningPackageCount,
  resolveAffectedGateExitCode,
  resolveAffectedGateIntegrityOptions,
} from './affected-test-gate.lib.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const fixturesDir = resolve(dirname(fileURLToPath(import.meta.url)), '__fixtures__')

function readFixture(name) {
  return readFileSync(resolve(fixturesDir, name), 'utf8')
}

const zeroTotals = { files: 0, tests: 0, passed: 0, failed: 0, skipped: 0 }

describe('resolveAffectedGateExitCode', () => {
  it('returns zero when turbo succeeds and no failed tasks are recorded', () => {
    expect(resolveAffectedGateExitCode(0, [])).toBe(0)
  })

  it('returns nonzero when failed tasks are recorded', () => {
    expect(resolveAffectedGateExitCode(1, ['@rpg/contracts#test'])).toBe(1)
    expect(resolveAffectedGateExitCode(0, ['@rpg/contracts#test'])).toBe(1)
  })
})

describe('resolveAffectedGateIntegrityOptions', () => {
  it('requires package and meaningful verification in gate mode by default', () => {
    expect(resolveAffectedGateIntegrityOptions('gate', {})).toEqual({
      allowEmptyAffected: false,
      requirePackageVerification: true,
      requireMeaningfulTests: true,
    })
  })

  it('relaxes verification for collect mode', () => {
    expect(resolveAffectedGateIntegrityOptions('collect', {})).toEqual({
      allowEmptyAffected: false,
      requirePackageVerification: false,
      requireMeaningfulTests: false,
    })
  })

  it('honors GATE_ALLOW_EMPTY_AFFECTED and GATE_REQUIRE_MEANINGFUL_TESTS=0', () => {
    expect(
      resolveAffectedGateIntegrityOptions('gate', {
        GATE_ALLOW_EMPTY_AFFECTED: '1',
        GATE_REQUIRE_MEANINGFUL_TESTS: '0',
      }),
    ).toEqual({
      allowEmptyAffected: true,
      requirePackageVerification: true,
      requireMeaningfulTests: false,
    })
  })
})

describe('parseRunningPackageCount', () => {
  it('reads turbo package counts from human output', () => {
    expect(parseRunningPackageCount(readFixture('turbo-empty-scope-output.txt'))).toBe(0)
    expect(parseRunningPackageCount(readFixture('turbo-success-with-tests-output.txt'))).toBe(2)
  })
})

describe('aggregateVitestExecutionTotals', () => {
  it('sums vitest summaries across packages', () => {
    expect(
      aggregateVitestExecutionTotals(readFixture('turbo-success-with-tests-output.txt')),
    ).toEqual({
      files: 3,
      tests: 20,
      passed: 20,
      failed: 0,
      skipped: 0,
    })
  })

  it('reports zero meaningful tests when vitest prints no tests', () => {
    expect(
      aggregateVitestExecutionTotals(readFixture('turbo-zero-meaningful-tests-output.txt')),
    ).toEqual(zeroTotals)
  })
})

describe('classifyAffectedGateOutcome', () => {
  it('returns verified_empty_scope for legitimate empty collect runs', () => {
    const telemetry = extractGateRunTelemetry(readFixture('turbo-empty-scope-output.txt'))
    const result = classifyAffectedGateOutcome({
      turboExitCode: 0,
      failedTasks: [],
      packageCount: telemetry.packageCount,
      testTotals: telemetry.testTotals,
      requirePackageVerification: false,
      requireMeaningfulTests: false,
      allowEmptyAffected: false,
    })
    expect(result).toEqual({ outcome: 'verified_empty_scope', exitCode: 0 })
  })

  it('fails gate mode when required scope is empty', () => {
    const telemetry = extractGateRunTelemetry(readFixture('turbo-empty-scope-output.txt'))
    const result = classifyAffectedGateOutcome({
      turboExitCode: 0,
      failedTasks: [],
      packageCount: telemetry.packageCount,
      testTotals: telemetry.testTotals,
      requirePackageVerification: true,
      requireMeaningfulTests: true,
      allowEmptyAffected: false,
    })
    expect(result).toEqual({ outcome: 'required_scope_empty', exitCode: 1 })
  })

  it('allows empty affected gate runs only with GATE_ALLOW_EMPTY_AFFECTED', () => {
    const telemetry = extractGateRunTelemetry(readFixture('turbo-empty-scope-output.txt'))
    const result = classifyAffectedGateOutcome({
      turboExitCode: 0,
      failedTasks: [],
      packageCount: telemetry.packageCount,
      testTotals: telemetry.testTotals,
      requirePackageVerification: true,
      requireMeaningfulTests: true,
      allowEmptyAffected: true,
    })
    expect(result).toEqual({ outcome: 'verified_empty_scope', exitCode: 0 })
  })

  it('detects required_no_tests_executed when packages run without tests', () => {
    const telemetry = extractGateRunTelemetry(readFixture('turbo-zero-meaningful-tests-output.txt'))
    const result = classifyAffectedGateOutcome({
      turboExitCode: 0,
      failedTasks: [],
      packageCount: telemetry.packageCount,
      testTotals: telemetry.testTotals,
      requirePackageVerification: true,
      requireMeaningfulTests: true,
      allowEmptyAffected: false,
    })
    expect(result).toEqual({ outcome: 'required_no_tests_executed', exitCode: 1 })
  })

  it('passes when meaningful tests executed successfully', () => {
    const telemetry = extractGateRunTelemetry(readFixture('turbo-success-with-tests-output.txt'))
    const result = classifyAffectedGateOutcome({
      turboExitCode: 0,
      failedTasks: [],
      packageCount: telemetry.packageCount,
      testTotals: telemetry.testTotals,
      requirePackageVerification: true,
      requireMeaningfulTests: true,
      allowEmptyAffected: false,
    })
    expect(result).toEqual({ outcome: 'verification_passed', exitCode: 0 })
  })
})

describe('formatAffectedGateSummary', () => {
  it('lists every failed task', () => {
    expect(
      formatAffectedGateSummary({
        outcome: 'verification_failed',
        failedTasks: ['@rpg/contracts#test', '@rpg/dashboard#test'],
      }),
    ).toBe('Affected validation failed:\n- @rpg/contracts#test\n- @rpg/dashboard#test')
  })

  it('does not claim success for verified empty scope', () => {
    expect(
      formatAffectedGateSummary({ outcome: 'verified_empty_scope', packageCount: 0 }),
    ).toContain('verified empty scope')
    expect(
      formatAffectedGateSummary({ outcome: 'verified_empty_scope', packageCount: 0 }),
    ).not.toContain('Affected validation passed.')
  })

  it('reports success only for verification_passed', () => {
    expect(formatAffectedGateSummary({ outcome: 'verification_passed' })).toBe(
      'Affected validation passed.',
    )
  })
})

describe('formatAffectedValidationSummary', () => {
  it('delegates failure formatting to formatAffectedGateSummary', () => {
    expect(formatAffectedValidationSummary(['@rpg/contracts#test', '@rpg/dashboard#test'])).toBe(
      'Affected validation failed:\n- @rpg/contracts#test\n- @rpg/dashboard#test',
    )
  })

  it('still reports passed for the legacy helper when no failures are present', () => {
    expect(formatAffectedValidationSummary([])).toBe('Affected validation passed.')
  })
})

describe('listFailedTasksFromTurboOutput', () => {
  it('parses the Failed line from turbo human output', () => {
    const fixture = readFixture('turbo-failure-output.txt')
    expect(listFailedTasksFromTurboOutput(fixture)).toEqual([
      '@rpg/contracts#test',
      '@rpg/dashboard#test',
    ])
  })
})

describe('listFailedTasksFromTurboLog', () => {
  it('parses failed tasks from a structured turbo log file', () => {
    const logContents = readFixture('turbo-probe-failure.turbo.json')
    expect(listFailedTasksFromTurboLog(logContents)).toEqual(['@rpg/contracts#test'])
  })
})

describe('hook contracts', () => {
  it('keeps pre-commit fast and moves broad affected tests to pre-push', () => {
    const preCommit = readFileSync(resolve(repoRoot, '.husky/pre-commit'), 'utf8')
    const prePushScript = readFileSync(resolve(repoRoot, 'package.json'), 'utf8')
    const commitMsg = readFileSync(resolve(repoRoot, '.husky/commit-msg'), 'utf8')

    expect(preCommit).toContain('gate:pre-commit:quality')
    expect(preCommit).not.toContain('test:affected:local')
    expect(preCommit).not.toContain('test:affected:gate')
    expect(preCommit).not.toContain('lint:affected')
    expect(preCommit).not.toContain('coverage')
    expect(preCommit).not.toContain('gate:pre-push')
    expect(preCommit).not.toContain('pnpm build')
    expect(prePushScript).toMatch(/"gate:pre-push":\s*"[^"]*gate:ci:quality/)
    expect(prePushScript).toContain('test:affected:gate')
    expect(prePushScript).toContain("TURBO_AFFECTED_FILTER='...[origin/main]'")
    expect(commitMsg).toContain('commitlint')
  })
})
