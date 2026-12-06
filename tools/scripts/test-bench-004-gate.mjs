#!/usr/bin/env node
/**
 * BENCH-004 bench profile gate — contracts, api, dashboard with fresh execution.
 *
 * Usage:
 *   node tools/scripts/test-bench-004-gate.mjs          # default: --force (close / CI profile)
 *   node tools/scripts/test-bench-004-gate.mjs --no-force # allow turbo cache
 *   node tools/scripts/test-bench-004-gate.mjs --dry-run  # fixture probe; writes coverage JSON only
 */

import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  buildBench004CoverageRecord,
  buildBench004TurboCommand,
  createBench004RunId,
  writeBench004CoverageJson,
} from './bench-004-gate.lib.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

function printHelp() {
  process.stderr.write(`${/** @type {string} */ (import.meta.url).split('/').pop()} [options]

Options:
  --force       Force turbo cache miss (default for pnpm test:bench-004:gate)
  --no-force    Allow turbo remote/local cache hits
  --dry-run     Build coverage JSON from fixtures without running turbo
  --help        Show this message
`)
}

/**
 * @param {string[]} argv
 */
function parseArgs(argv) {
  let force = true
  let dryRun = false

  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      printHelp()
      process.exit(0)
    }
    if (arg === '--force') {
      force = true
      continue
    }
    if (arg === '--no-force') {
      force = false
      continue
    }
    if (arg === '--dry-run') {
      dryRun = true
      continue
    }
    process.stderr.write(`Unknown option: ${arg}\n`)
    printHelp()
    process.exit(1)
  }

  return { force, dryRun }
}

/**
 * @param {{ force: boolean }} options
 */
function runTurboBenchProfile(options) {
  const { command, args, cwd } = buildBench004TurboCommand(repoRoot, { force: options.force })

  return new Promise((resolvePromise, reject) => {
    const chunks = []
    const child = spawn('pnpm', args, {
      cwd,
      env: process.env,
      stdio: ['inherit', 'pipe', 'pipe'],
    })

    child.stdout.on('data', (chunk) => {
      chunks.push(chunk)
      process.stdout.write(chunk)
    })
    child.stderr.on('data', (chunk) => {
      chunks.push(chunk)
      process.stderr.write(chunk)
    })
    child.on('close', (code) => {
      resolvePromise({
        command,
        output: Buffer.concat(chunks).toString('utf8'),
        turboExitCode: code,
      })
    })
    child.on('error', reject)
  })
}

function loadDryRunFixture() {
  const fixtureRoot = resolve(dirname(fileURLToPath(import.meta.url)), '__fixtures__')
  const output = readFileSync(resolve(fixtureRoot, 'bench-004-dry-run-output.txt'), 'utf8')
  const logContents = readFileSync(resolve(fixtureRoot, 'bench-004-dry-run.turbo.json'), 'utf8')
  return { output, logContents, turboExitCode: 0 }
}

async function main() {
  const { force, dryRun } = parseArgs(process.argv.slice(2))
  const runId = createBench004RunId()
  const { command } = buildBench004TurboCommand(repoRoot, { force })

  /** @type {{ output: string; logContents?: string; turboExitCode: number | null }} */
  let runResult
  if (dryRun) {
    runResult = loadDryRunFixture()
    process.stderr.write('test:bench-004:gate dry-run — turbo skipped; emitting coverage JSON.\n')
  } else {
    runResult = await runTurboBenchProfile({ force })
  }

  const record = buildBench004CoverageRecord({
    repoRoot,
    runId,
    command,
    output: runResult.output,
    logContents: runResult.logContents,
    turboExitCode: runResult.turboExitCode,
    force,
  })

  const coveragePath = writeBench004CoverageJson(repoRoot, record)
  process.stderr.write(`bench-004 coverage written: ${coveragePath}\n`)

  if (record.failedTasks.length > 0 || record.outcome !== 'verification_passed') {
    process.exit(1)
  }
  process.exit(runResult.turboExitCode === 0 ? 0 : 1)
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
  process.exit(1)
})
