import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  DevSlotError,
  assertNoConflictingNextDev,
  assertStopAllowed,
  CANONICAL_PORTS,
  envForSlot,
  findFirstFreeSlotIndex,
  isCanonicalPrimaryPorts,
  portsForSlot,
  refuseStopPrimary,
} from './dev-slot.lib.mjs'

describe('portsForSlot', () => {
  it('maps slot index to aligned offsets', () => {
    assert.deepEqual(portsForSlot(0), CANONICAL_PORTS)
    assert.deepEqual(portsForSlot(2), {
      PROXY_PORT: 8082,
      PUBLIC_PORT: 3002,
      DASHBOARD_PORT: 5175,
      BENCH_PORT: 5176,
      PORT: 5003,
    })
  })
})

describe('envForSlot', () => {
  it('sets BENCH_URL to the slot bench port on 127.0.0.1', () => {
    const env = envForSlot(portsForSlot(3))
    assert.equal(env.BENCH_URL, 'http://127.0.0.1:5177')
    assert.equal(env.PROXY_PORT, '8083')
    assert.equal(env.BENCH_PORT, '5177')
  })
})

describe('primary refusal', () => {
  it('refuses stop without state on slot 0', () => {
    assert.throws(() => refuseStopPrimary(0, false), DevSlotError)
  })

  it('refuses stop even with state on slot 0', () => {
    assert.throws(() => refuseStopPrimary(0, true), DevSlotError)
  })

  it('refuses stop when helper did not own the slot', () => {
    assert.throws(
      () => assertStopAllowed(2, false),
      (err) => {
        assert.equal(err.code, 'refuse_unowned')
        return true
      },
    )
  })

  it('allows stop for owned non-primary slot', () => {
    assert.doesNotThrow(() => assertStopAllowed(2, true))
  })
})

describe('isCanonicalPrimaryPorts', () => {
  it('detects canonical layout', () => {
    assert.equal(isCanonicalPrimaryPorts(CANONICAL_PORTS), true)
    assert.equal(isCanonicalPrimaryPorts(portsForSlot(1)), false)
  })
})

describe('assertNoConflictingNextDev', () => {
  it('allows start when no lock file', () => {
    assert.doesNotThrow(() => assertNoConflictingNextDev('/tmp/no-such-checkout', portsForSlot(1)))
  })
})

describe('findFirstFreeSlotIndex', () => {
  it('skips slot 0 and picks first free', () => {
    const taken = new Set([1, 2])
    const idx = findFirstFreeSlotIndex(5, (_ports) => {
      const slot = _ports.PROXY_PORT - CANONICAL_PORTS.PROXY_PORT
      return !taken.has(slot)
    })
    assert.equal(idx, 3)
  })
})
