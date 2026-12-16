import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  RESOLVE_FIELD_CONTROL_SIZE_CALL_ALLOWLIST,
  RESOLVE_FORM_DENSITY_CALL_ALLOWLIST,
  RESOLVE_FORM_DENSITY_DASHBOARD_CALL_ALLOWLIST,
  assertAllowlistedCallSites,
  findProductionResolveFieldControlSizeCallSites,
  findProductionResolveFormDensityCallSitesInDashboard,
  findProductionResolveFormDensityCallSitesInUi,
} from './form-density-map-ownership.guard.lib'

const repoRoot = join(fileURLToPath(new URL('.', import.meta.url)), '../../../..')

/** Representative unauthorized consumer from PR review — must stay off the allowlist. */
const REPRESENTATIVE_UNAUTHORIZED_UI_CONSUMER =
  'packages/ui/src/form/containers/form-dependent-section.client.tsx'

/** Representative unauthorized dashboard consumer — must stay off the dashboard allowlist. */
const REPRESENTATIVE_UNAUTHORIZED_DASHBOARD_CONSUMER =
  'apps/dashboard/src/features/content/feats/components/requirement-editor.tsx'

describe('resolveFormDensity production allowlist', () => {
  it('keeps consumer containers off the ui allowlist', () => {
    expect(RESOLVE_FORM_DENSITY_CALL_ALLOWLIST.has(REPRESENTATIVE_UNAUTHORIZED_UI_CONSUMER)).toBe(
      false,
    )
  })

  it('keeps inherited dashboard consumers off the dashboard allowlist', () => {
    expect(
      RESOLVE_FORM_DENSITY_DASHBOARD_CALL_ALLOWLIST.has(
        REPRESENTATIVE_UNAUTHORIZED_DASHBOARD_CONSUMER,
      ),
    ).toBe(false)
  })

  it('matches every @rpg/ui production call site to justified owners', () => {
    const callSites = findProductionResolveFormDensityCallSitesInUi(repoRoot)
    expect(() =>
      assertAllowlistedCallSites(
        callSites,
        RESOLVE_FORM_DENSITY_CALL_ALLOWLIST,
        'resolveFormDensity',
      ),
    ).not.toThrow()
    expect(callSites).toEqual([...RESOLVE_FORM_DENSITY_CALL_ALLOWLIST].sort())
  })

  it('has no unauthorized dashboard production call sites', () => {
    const callSites = findProductionResolveFormDensityCallSitesInDashboard(repoRoot)
    expect(() =>
      assertAllowlistedCallSites(
        callSites,
        RESOLVE_FORM_DENSITY_DASHBOARD_CALL_ALLOWLIST,
        'resolveFormDensity',
      ),
    ).not.toThrow()
    expect(callSites).toEqual([])
  })

  it('rejects a representative unauthorized ui consumer if reintroduced', () => {
    const violationSites = [
      ...findProductionResolveFormDensityCallSitesInUi(repoRoot),
      REPRESENTATIVE_UNAUTHORIZED_UI_CONSUMER,
    ].sort()

    expect(() =>
      assertAllowlistedCallSites(
        violationSites,
        RESOLVE_FORM_DENSITY_CALL_ALLOWLIST,
        'resolveFormDensity',
      ),
    ).toThrow(/Unauthorized production `resolveFormDensity`/)
  })

  it('rejects a representative unauthorized dashboard consumer if reintroduced', () => {
    const violationSites = [
      ...findProductionResolveFormDensityCallSitesInDashboard(repoRoot),
      REPRESENTATIVE_UNAUTHORIZED_DASHBOARD_CONSUMER,
    ].sort()

    expect(() =>
      assertAllowlistedCallSites(
        violationSites,
        RESOLVE_FORM_DENSITY_DASHBOARD_CALL_ALLOWLIST,
        'resolveFormDensity',
      ),
    ).toThrow(/Unauthorized production `resolveFormDensity`/)
  })
})

describe('resolveFieldControlSize production allowlist', () => {
  it('matches every production call site to justified owners', () => {
    const callSites = findProductionResolveFieldControlSizeCallSites(repoRoot)
    expect(() =>
      assertAllowlistedCallSites(
        callSites,
        RESOLVE_FIELD_CONTROL_SIZE_CALL_ALLOWLIST,
        'resolveFieldControlSize',
      ),
    ).not.toThrow()
    expect(callSites).toEqual([...RESOLVE_FIELD_CONTROL_SIZE_CALL_ALLOWLIST].sort())
  })
})
