import { describe, expect, it } from 'vitest'

import {
  readMasterDetailPanelShowUnavailable,
  resetMasterDetailPanelVisibilitySessionsForTests,
  writeMasterDetailPanelShowUnavailable,
} from '../master-detail-panel-visibility-session.lib'

describe('master-detail-panel-visibility-session.lib', () => {
  it('retains show-unavailable across remount scope until reset epoch changes', () => {
    resetMasterDetailPanelVisibilitySessionsForTests()

    const session = { scopeKey: 'entity:traits', resetEpoch: 0 }
    expect(readMasterDetailPanelShowUnavailable(session)).toBe(false)

    writeMasterDetailPanelShowUnavailable(session, true)
    expect(readMasterDetailPanelShowUnavailable(session)).toBe(true)

    expect(readMasterDetailPanelShowUnavailable({ ...session, resetEpoch: 1 })).toBe(false)

    writeMasterDetailPanelShowUnavailable({ ...session, resetEpoch: 1 }, true)
    expect(readMasterDetailPanelShowUnavailable({ ...session, resetEpoch: 0 })).toBe(false)
    expect(readMasterDetailPanelShowUnavailable({ ...session, resetEpoch: 1 })).toBe(true)
  })
})
