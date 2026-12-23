/**
 * Isolated dev stack slots — port layout, state, and stop safety.
 * Port parsing defers to parse-dev-port.mjs (Phase 3).
 */

import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

import { parseDevPort } from './parse-dev-port.mjs'

/** @typedef {{ PROXY_PORT: number, PUBLIC_PORT: number, DASHBOARD_PORT: number, BENCH_PORT: number, PORT: number }} SlotPorts */

export const CANONICAL_PORTS = /** @type {const} */ ({
  PROXY_PORT: 8080,
  PUBLIC_PORT: 3000,
  DASHBOARD_PORT: 5173,
  BENCH_PORT: 5174,
  PORT: 5001,
})

/** Slot 0 is the human primary; isolated slots start at index 1. */
export const DEFAULT_MAX_SLOT_INDEX = 8

const PORT_KEYS = /** @type {(keyof SlotPorts)[]} */ ([
  'PROXY_PORT',
  'PUBLIC_PORT',
  'DASHBOARD_PORT',
  'BENCH_PORT',
  'PORT',
])

/**
 * @param {number} slotIndex
 * @returns {SlotPorts}
 */
export function portsForSlot(slotIndex) {
  if (!Number.isInteger(slotIndex) || slotIndex < 0) {
    throw new Error(`Invalid slot index ${slotIndex}`)
  }
  return {
    PROXY_PORT: CANONICAL_PORTS.PROXY_PORT + slotIndex,
    PUBLIC_PORT: CANONICAL_PORTS.PUBLIC_PORT + slotIndex,
    DASHBOARD_PORT: CANONICAL_PORTS.DASHBOARD_PORT + slotIndex,
    BENCH_PORT: CANONICAL_PORTS.BENCH_PORT + slotIndex,
    PORT: CANONICAL_PORTS.PORT + slotIndex,
  }
}

/**
 * @param {SlotPorts} ports
 */
export function isCanonicalPrimaryPorts(ports) {
  return PORT_KEYS.every((key) => ports[key] === CANONICAL_PORTS[key])
}

/**
 * Explicit upstream URLs so the proxy cannot inherit a stale primary bench.
 * @param {SlotPorts} ports
 */
export function envForSlot(ports) {
  return {
    PROXY_PORT: String(ports.PROXY_PORT),
    PUBLIC_PORT: String(ports.PUBLIC_PORT),
    DASHBOARD_PORT: String(ports.DASHBOARD_PORT),
    BENCH_PORT: String(ports.BENCH_PORT),
    PORT: String(ports.PORT),
    BENCH_URL: `http://127.0.0.1:${ports.BENCH_PORT}`,
    PUBLIC_URL: `http://127.0.0.1:${ports.PUBLIC_PORT}`,
    DASHBOARD_URL: `http://127.0.0.1:${ports.DASHBOARD_PORT}`,
    API_URL: `http://127.0.0.1:${ports.PORT}`,
  }
}

/**
 * @param {string} repoRoot
 */
export function slotsStateDir(repoRoot) {
  return path.join(repoRoot, '.tmp', 'dev-slots')
}

/**
 * @param {string} repoRoot
 * @param {number} slotIndex
 */
export function slotStatePath(repoRoot, slotIndex) {
  return path.join(slotsStateDir(repoRoot), `slot-${slotIndex}.json`)
}

/**
 * @param {string} repoRoot
 * @param {number} slotIndex
 */
export function slotLogPath(repoRoot, slotIndex) {
  return path.join(slotsStateDir(repoRoot), `slot-${slotIndex}.log`)
}

/**
 * @param {string} message
 */
export class DevSlotError extends Error {
  /**
   * @param {string} message
   * @param {{ code?: string }} [options]
   */
  constructor(message, options = {}) {
    super(message)
    this.name = 'DevSlotError'
    this.code = options.code ?? 'dev_slot_error'
  }
}

/**
 * @param {number | undefined} slotIndex
 * @param {boolean} hasRecordedState
 */
export function refuseStopPrimary(slotIndex, hasRecordedState) {
  if (slotIndex === 0 && !hasRecordedState) {
    throw new DevSlotError(
      'Refusing to stop the human-owned primary stack (canonical :8080 slot). No helper state file.',
      { code: 'refuse_primary' },
    )
  }
  if (slotIndex === 0 && hasRecordedState) {
    // Helper may have recorded slot 0 in tests; still refuse — agents must not stop primary.
    throw new DevSlotError(
      'Refusing to stop canonical primary slot (PROXY_PORT 8080). Use human process management.',
      { code: 'refuse_primary' },
    )
  }
}

/**
 * @param {number} slotIndex
 * @param {boolean} hasRecordedState
 */
export function assertStopAllowed(slotIndex, hasRecordedState) {
  refuseStopPrimary(slotIndex, hasRecordedState)
  if (!hasRecordedState) {
    throw new DevSlotError(
      `Refusing to stop slot ${slotIndex}: not started by this helper (missing state file).`,
      { code: 'refuse_unowned' },
    )
  }
}

/**
 * @param {number} port
 * @returns {number | null}
 */
export function listenerPidForPort(port) {
  try {
    const out = execFileSync('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim()
    if (!out) return null
    const first = out
      .split('\n')
      .map((line) => line.trim())
      .find(Boolean)
    return first ? Number(first) : null
  } catch {
    return null
  }
}

/**
 * @param {number} pid
 * @returns {string | null}
 */
export function processCwd(pid) {
  try {
    const out = execFileSync('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const line = out.split('\n').find((row) => row.startsWith('n'))
    return line ? line.slice(1) : null
  } catch {
    return null
  }
}

/**
 * @param {string} dir
 */
export function gitCheckoutInfo(dir) {
  try {
    const root = execFileSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], {
      encoding: 'utf8',
    }).trim()
    const head = execFileSync('git', ['-C', dir, 'rev-parse', '--short', 'HEAD'], {
      encoding: 'utf8',
    }).trim()
    const branch = execFileSync('git', ['-C', dir, 'branch', '--show-current'], {
      encoding: 'utf8',
    }).trim()
    return { root, head, branch: branch || '(detached)' }
  } catch {
    return null
  }
}

/**
 * @param {SlotPorts} ports
 */
/**
 * @param {string} publicAppDir
 */
export function readNextDevLock(publicAppDir) {
  const lockPath = path.join(publicAppDir, '.next/dev/lock')
  if (!fs.existsSync(lockPath)) {
    return null
  }
  try {
    return JSON.parse(fs.readFileSync(lockPath, 'utf8'))
  } catch {
    return null
  }
}

/**
 * Next allows one `next dev` per app directory; isolated slots need a separate worktree.
 * @param {string} runDir
 * @param {SlotPorts} ports
 */
export function assertNoConflictingNextDev(runDir, ports) {
  const lock = readNextDevLock(path.join(runDir, 'apps/public'))
  if (!lock?.pid) {
    return
  }

  try {
    process.kill(lock.pid, 0)
  } catch {
    return
  }

  if (lock.port === ports.PUBLIC_PORT) {
    return
  }

  throw new DevSlotError(
    `Next.js dev is already running for this checkout (pid ${lock.pid} on port ${lock.port}). ` +
      `Start isolated slots from a separate git worktree via --cwd.`,
    { code: 'next_dev_lock' },
  )
}

/**
 * @param {SlotPorts} ports
 */
export function portsBusy(ports) {
  /** @type {{ port: number, key: string, pid: number }[]} */
  const busy = []
  for (const key of PORT_KEYS) {
    const port = ports[key]
    const pid = listenerPidForPort(port)
    if (pid != null) {
      busy.push({ key, port, pid })
    }
  }
  return busy
}

/**
 * @param {number} maxSlotIndex
 * @param {(ports: SlotPorts) => boolean} isFree
 * @returns {number | null}
 */
export function findFirstFreeSlotIndex(maxSlotIndex, isFree) {
  for (let slotIndex = 1; slotIndex <= maxSlotIndex; slotIndex++) {
    if (isFree(portsForSlot(slotIndex))) {
      return slotIndex
    }
  }
  return null
}

/**
 * @param {string} repoRoot
 * @param {import('node:fs').PathLike} statePath
 * @param {object} state
 */
export function writeSlotState(repoRoot, statePath, state) {
  fs.mkdirSync(slotsStateDir(repoRoot), { recursive: true })
  fs.writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
}

/**
 * @param {string} statePath
 */
export function readSlotState(statePath) {
  if (!fs.existsSync(statePath)) {
    return null
  }
  return JSON.parse(fs.readFileSync(statePath, 'utf8'))
}

/**
 * @param {string} repoRoot
 * @param {number} slotIndex
 * @param {string} cwd
 * @param {SlotPorts} ports
 * @param {number} launcherPid
 */
export function recordSlotState(repoRoot, slotIndex, cwd, ports, launcherPid) {
  const checkout = gitCheckoutInfo(cwd)
  const origin = `http://127.0.0.1:${ports.PROXY_PORT}`
  /** @type {const} */
  const state = {
    version: 1,
    slotIndex,
    startedAt: new Date().toISOString(),
    cwd,
    checkout,
    ports,
    origin,
    launcherPid,
    env: envForSlot(ports),
  }
  writeSlotState(repoRoot, slotStatePath(repoRoot, slotIndex), state)
  return state
}

/**
 * Detach `pnpm dev` from the launching terminal (new session / process group).
 * @param {string} repoRoot
 * @param {number} slotIndex
 * @param {NodeJS.ProcessEnv} extraEnv
 */
export function startDetachedDev(repoRoot, slotIndex, extraEnv) {
  const logPath = slotLogPath(repoRoot, slotIndex)
  fs.mkdirSync(slotsStateDir(repoRoot), { recursive: true })
  const logFd = fs.openSync(logPath, 'a')

  const child = spawn('pnpm', ['dev'], {
    cwd: repoRoot,
    env: { ...process.env, ...extraEnv },
    detached: true,
    stdio: ['ignore', logFd, logFd],
  })
  child.unref()
  fs.closeSync(logFd)
  return child.pid
}

/**
 * @param {number} launcherPid
 */
export function stopLauncher(launcherPid) {
  try {
    process.kill(-launcherPid, 'SIGTERM')
  } catch {
    try {
      process.kill(launcherPid, 'SIGTERM')
    } catch {
      // already gone
    }
  }
}

/**
 * @param {string} origin
 * @param {string[]} paths
 * @param {number} timeoutMs
 */
export async function waitForPaths(origin, paths, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  /** @type {{ path: string, lastError?: string }[]} */
  const pending = paths.map((p) => ({ path: p }))

  while (Date.now() < deadline) {
    let allOk = true
    for (const entry of pending) {
      const url = `${origin}${entry.path}`
      try {
        const res = await fetch(url, { redirect: 'follow' })
        if (res.status >= 200 && res.status < 400) {
          entry.lastError = undefined
          continue
        }
        entry.lastError = `HTTP ${res.status}`
        allOk = false
      } catch (err) {
        entry.lastError = err instanceof Error ? err.message : String(err)
        allOk = false
      }
    }
    if (allOk) {
      return
    }
    await new Promise((r) => setTimeout(r, 500))
  }

  const details = pending
    .filter((e) => e.lastError)
    .map((e) => `${e.path}: ${e.lastError}`)
    .join('; ')
  throw new DevSlotError(`Readiness timeout after ${timeoutMs}ms (${details})`, {
    code: 'readiness_timeout',
  })
}

/**
 * @param {number} maxSlotIndex
 */
export function slotIndicesToInspect(maxSlotIndex) {
  const indices = [0]
  for (let i = 1; i <= maxSlotIndex; i++) {
    indices.push(i)
  }
  return indices
}

/**
 * @param {number} slotIndex
 * @param {SlotPorts} ports
 */
export function describeSlotPorts(slotIndex, ports) {
  return {
    slotIndex,
    ports,
    origin: `http://127.0.0.1:${ports.PROXY_PORT}`,
    primary: slotIndex === 0 || isCanonicalPrimaryPorts(ports),
  }
}

/**
 * @param {SlotPorts} ports
 */
export function inspectPortListeners(ports) {
  /** @type {Record<string, { port: number, pid: number | null, cwd: string | null, checkout: ReturnType<typeof gitCheckoutInfo> }>} */
  const listeners = {}
  for (const key of PORT_KEYS) {
    const port = ports[key]
    const pid = listenerPidForPort(port)
    const cwd = pid != null ? processCwd(pid) : null
    const checkout = cwd ? gitCheckoutInfo(cwd) : null
    listeners[key] = { port, pid, cwd, checkout }
  }
  const proxyPid = listeners.PROXY_PORT.pid
  return {
    listeners,
    proxyPid,
    summaryCheckout:
      proxyPid != null && listeners.PROXY_PORT.checkout ? listeners.PROXY_PORT.checkout : null,
  }
}

/**
 * Slot indices include 0 (canonical primary layout).
 * @param {string | undefined} value
 * @param {number} fallback
 */
export function parseSlotIndexArg(value, fallback) {
  if (value === undefined || value === '') return fallback
  const slotIndex = Number(value)
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex > 65_535) {
    throw new Error(`Invalid slot index ${JSON.stringify(value)} (expected 0–65535)`)
  }
  return slotIndex
}
