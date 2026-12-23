import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { parseDevPort } from './parse-dev-port.mjs'

describe('parseDevPort', () => {
  it('returns default when unset', () => {
    assert.equal(parseDevPort(undefined, 5173), 5173)
    assert.equal(parseDevPort('', 5173), 5173)
  })

  it('parses valid ports', () => {
    assert.equal(parseDevPort('3000', 0), 3000)
    assert.equal(parseDevPort('65535', 0), 65_535)
  })

  it('rejects invalid ports', () => {
    assert.throws(() => parseDevPort('0', 5173), /Invalid dev port/)
    assert.throws(() => parseDevPort('-1', 5173), /Invalid dev port/)
    assert.throws(() => parseDevPort('abc', 5173), /Invalid dev port/)
  })
})
