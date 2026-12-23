#!/usr/bin/env node
/**
 * Detached isolated dev stack helper.
 *
 * Usage:
 *   node tools/dev/dev-slot.mjs inspect [--max-slot 8]
 *   node tools/dev/dev-slot.mjs start [--slot N] [--cwd <worktree>] [--ready-timeout 90000]
 *
 * Isolated slots need a worktree when the primary Next dev lock is already held in apps/public.
 *   node tools/dev/dev-slot.mjs stop --slot N
 *   node tools/dev/dev-slot.mjs list
 */

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

import {
  DevSlotError,
  assertNoConflictingNextDev,
  assertStopAllowed,
  describeSlotPorts,
  envForSlot,
  findFirstFreeSlotIndex,
  inspectPortListeners,
  parseSlotIndexArg,
  portsBusy,
  portsForSlot,
  readSlotState,
  recordSlotState,
  slotIndicesToInspect,
  slotStatePath,
  slotsStateDir,
  startDetachedDev,
  stopLauncher,
  waitForPaths,
} from './dev-slot.lib.mjs'
const READY_PATHS = ['/api/health', '/login', '/app/']

function repoRootFromCwd(startDir) {
  return execFileSync('git', ['-C', startDir, 'rev-parse', '--show-toplevel'], {
    encoding: 'utf8',
  }).trim()
}

/**
 * @param {string | undefined} value
 * @param {number} fallback
 */
function parsePositiveIntArg(value, fallback, label) {
  if (value === undefined || value === '') return fallback
  const n = Number(value)
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error(`Invalid ${label} ${JSON.stringify(value)}`)
  }
  return n
}

function usage() {
  console.error(`Usage: dev-slot.mjs <inspect|start|stop|list> [options]

Commands:
  inspect   Show canonical and nearby slot ports with PID, cwd, checkout
  start     Detach-start pnpm dev on a free isolated slot (index >= 1)
  stop      Stop only a slot recorded by this helper (never primary :8080)
  list      List helper state files under .tmp/dev-slots/

Options:
  --slot <n>           Slot index (0 = primary layout; start requires >= 1)
  --cwd <path>         Checkout to run (default: git root)
  --max-slot <n>       Highest slot index for inspect/auto-pick (default: 8)
  --ready-timeout <ms> Readiness wait for start (default: 90000)
`)
}

/**
 * @param {string[]} argv
 */
function parseArgs(argv) {
  /** @type {{ command?: string, slot?: number, cwd?: string, maxSlot: number, readyTimeout: number }} */
  const out = { maxSlot: 8, readyTimeout: 90_000 }
  const positionals = []
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--slot') {
      out.slot = parseSlotIndexArg(argv[++i], 1)
      continue
    }
    if (arg === '--cwd') {
      out.cwd = argv[++i]
      continue
    }
    if (arg === '--max-slot') {
      out.maxSlot = parseSlotIndexArg(argv[++i], 8)
      continue
    }
    if (arg === '--ready-timeout') {
      out.readyTimeout = parsePositiveIntArg(argv[++i], 90_000, 'ready-timeout (ms)')
      continue
    }
    if (arg === '--help' || arg === '-h') {
      usage()
      process.exit(0)
    }
    positionals.push(arg)
  }
  out.command = positionals[0]
  return out
}

async function cmdInspect(repoRoot, maxSlot) {
  const lines = []
  for (const slotIndex of slotIndicesToInspect(maxSlot)) {
    const ports = portsForSlot(slotIndex)
    const meta = describeSlotPorts(slotIndex, ports)
    const detail = inspectPortListeners(ports)
    const busy = portsBusy(ports)
    const statePath = slotStatePath(repoRoot, slotIndex)
    const state = readSlotState(statePath)
    lines.push({
      ...meta,
      busy,
      helperOwned: Boolean(state),
      helperLauncherPid: state?.launcherPid ?? null,
      ...detail,
    })
  }
  console.log(JSON.stringify({ repoRoot, slots: lines }, null, 2))
}

async function cmdList(repoRoot) {
  const dir = slotsStateDir(repoRoot)
  if (!fs.existsSync(dir)) {
    console.log(JSON.stringify({ slots: [] }, null, 2))
    return
  }
  const files = fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort()
  const slots = files.map((name) => {
    const full = path.join(dir, name)
    return { file: full, state: readSlotState(full) }
  })
  console.log(JSON.stringify({ slots }, null, 2))
}

/**
 * @param {string} repoRoot
 * @param {number | undefined} requestedSlot
 * @param {string} cwd
 * @param {number} maxSlot
 * @param {number} readyTimeout
 */
async function cmdStart(repoRoot, requestedSlot, cwd, maxSlot, readyTimeout) {
  let slotIndex = requestedSlot
  if (slotIndex === undefined) {
    const picked = findFirstFreeSlotIndex(maxSlot, (ports) => portsBusy(ports).length === 0)
    if (picked == null) {
      throw new DevSlotError(`No free slot in 1..${maxSlot}`, { code: 'no_free_slot' })
    }
    slotIndex = picked
  }

  if (slotIndex < 1) {
    throw new DevSlotError('start requires slot index >= 1 (primary :8080 is human-owned)', {
      code: 'refuse_primary',
    })
  }

  const ports = portsForSlot(slotIndex)
  const busy = portsBusy(ports)
  if (busy.length > 0) {
    const desc = busy.map((b) => `${b.key}=${b.port} pid ${b.pid}`).join(', ')
    throw new DevSlotError(`Port(s) already in use: ${desc}`, { code: 'port_busy' })
  }

  const statePath = slotStatePath(repoRoot, slotIndex)
  if (readSlotState(statePath)) {
    throw new DevSlotError(
      `State file already exists for slot ${slotIndex}; stop it first or remove stale state`,
      { code: 'stale_state' },
    )
  }

  const runDir = path.resolve(cwd)
  assertNoConflictingNextDev(runDir, ports)
  const slotEnv = envForSlot(ports)
  const launcherPid = startDetachedDev(runDir, slotIndex, slotEnv)
  if (launcherPid == null) {
    throw new DevSlotError('Failed to detach-start pnpm dev', { code: 'spawn_failed' })
  }

  const state = recordSlotState(repoRoot, slotIndex, runDir, ports, launcherPid)
  const origin = state.origin

  try {
    await waitForPaths(origin, READY_PATHS, readyTimeout)
  } catch (err) {
    stopLauncher(launcherPid)
    fs.rmSync(statePath, { force: true })
    throw err
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        slotIndex,
        origin,
        launcherPid,
        ports,
        benchUrl: slotEnv.BENCH_URL,
        statePath,
        logPath: path.join(slotsStateDir(repoRoot), `slot-${slotIndex}.log`),
      },
      null,
      2,
    ),
  )
}

async function cmdStop(repoRoot, slotIndex) {
  if (slotIndex === undefined) {
    throw new DevSlotError('stop requires --slot <n>', { code: 'usage' })
  }

  const statePath = slotStatePath(repoRoot, slotIndex)
  const state = readSlotState(statePath)
  assertStopAllowed(slotIndex, Boolean(state))

  stopLauncher(state.launcherPid)
  fs.rmSync(statePath, { force: true })

  console.log(
    JSON.stringify(
      {
        ok: true,
        stoppedSlot: slotIndex,
        launcherPid: state.launcherPid,
        origin: state.origin,
      },
      null,
      2,
    ),
  )
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (!args.command) {
    usage()
    process.exit(1)
  }

  const repoRoot = repoRootFromCwd(args.cwd ?? process.cwd())

  try {
    switch (args.command) {
      case 'inspect':
        await cmdInspect(repoRoot, args.maxSlot)
        break
      case 'list':
        await cmdList(repoRoot)
        break
      case 'start':
        await cmdStart(repoRoot, args.slot, args.cwd ?? repoRoot, args.maxSlot, args.readyTimeout)
        break
      case 'stop':
        await cmdStop(repoRoot, args.slot)
        break
      default:
        usage()
        process.exit(1)
    }
  } catch (err) {
    const payload =
      err instanceof DevSlotError
        ? { ok: false, code: err.code, error: err.message }
        : { ok: false, error: err instanceof Error ? err.message : String(err) }
    console.error(JSON.stringify(payload, null, 2))
    process.exit(1)
  }
}

await main()
