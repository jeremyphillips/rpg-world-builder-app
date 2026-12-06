import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import {
  BENCH_004_PACKAGES,
  buildBench004CoverageRecord,
  buildBench004TurboCommand,
  writeBench004CoverageJson,
} from './bench-004-gate.lib.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const fixturesDir = resolve(dirname(fileURLToPath(import.meta.url)), '__fixtures__')

function readFixture(name) {
  return readFileSync(resolve(fixturesDir, name), 'utf8')
}

describe('buildBench004TurboCommand', () => {
  it('targets the three bench packages and forces cache misses by default', () => {
    const { command, args } = buildBench004TurboCommand('/repo', { force: true })
    expect(command).toContain('turbo run test')
    expect(args).toContain('--force')
    for (const pkg of BENCH_004_PACKAGES) {
      expect(args).toEqual(expect.arrayContaining(['--filter', pkg]))
    }
  })
})

describe('buildBench004CoverageRecord', () => {
  it('builds a non-vacuous coverage record from dry-run fixtures', () => {
    const record = buildBench004CoverageRecord({
      repoRoot,
      runId: 'probe-run',
      command: 'pnpm exec turbo run test --force',
      output: readFixture('bench-004-dry-run-output.txt'),
      logContents: readFixture('bench-004-dry-run.turbo.json'),
      turboExitCode: 0,
      force: true,
    })

    expect(record.profile).toBe('bench-004')
    expect(record.vacuous).toBe(false)
    expect(record.packages).toEqual(BENCH_004_PACKAGES)
    expect(record.packageCount).toBe(3)
    expect(record.testTotals.tests).toBeGreaterThan(0)
    expect(record.outcome).toBe('verification_passed')
    expect(record.failedTasks).toEqual([])
    expect(record.git).toEqual(expect.objectContaining({ sha: expect.any(String) }))
  })

  it('writes a versioned coverage file without clobbering baseline names', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bench-004-coverage-'))
    try {
      const record = buildBench004CoverageRecord({
        repoRoot: dir,
        runId: 'probe-run',
        command: 'pnpm exec turbo run test --force',
        output: readFixture('bench-004-dry-run-output.txt'),
        turboExitCode: 0,
        force: true,
      })
      const path = writeBench004CoverageJson(dir, record)
      expect(path).toMatch(/bench-004-gate-coverage-probe-run\.json$/)
      const parsed = JSON.parse(readFileSync(path, 'utf8'))
      expect(parsed.runId).toBe('probe-run')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
