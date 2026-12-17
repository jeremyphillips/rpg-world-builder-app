import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

/** Pure-map definition — not a call site. */
export const RESOLVE_FORM_DENSITY_MAP_PATH = 'packages/ui/src/form/form-density.ts'

/**
 * Production owners allowed to call `resolveFormDensity` — boundary writers and pure-map
 * consumers that map density for a single write (section hooks, array density, field config).
 */
export const RESOLVE_FORM_DENSITY_CALL_ALLOWLIST = new Set([
  RESOLVE_FORM_DENSITY_MAP_PATH,
  'packages/ui/src/form/context/form-section.context.tsx',
  'packages/ui/src/form/presentation/resolve-form-section-header-presentation.lib.ts',
  'packages/ui/src/form/renderers/field-renderer-config.lib.ts',
  'packages/ui/src/form/config/array/resolve-array-section-densities.lib.ts',
  'packages/ui/src/form/resolve-field-control-size.lib.ts',
])

/**
 * Dashboard production code must not call `resolveFormDensity`; use presentation hooks and
 * `FormRhythmStack` instead. Retain entries only for documented boundary owners (none expected).
 */
export const RESOLVE_FORM_DENSITY_DASHBOARD_CALL_ALLOWLIST = new Set<string>([])

/** Production owners allowed to call `resolveFieldControlSize`. */
export const RESOLVE_FIELD_CONTROL_SIZE_CALL_ALLOWLIST = new Set([
  'packages/ui/src/form/resolve-field-control-size.lib.ts',
  'packages/ui/src/form/context/form-section.context.tsx',
  'packages/ui/src/form/renderers/field-renderer-config.lib.ts',
  'packages/ui/src/form/renderers/fields/control-slot-field-renderer.client.tsx',
  'packages/ui/src/form/config/array/resolve-array-section-densities.lib.ts',
  'packages/ui/src/components/field/search-bar/search-bar-control-size.lib.ts',
])

function isProductionSource(relativePath: string): boolean {
  if (!relativePath.endsWith('.ts') && !relativePath.endsWith('.tsx')) return false
  if (relativePath.includes('.test.')) return false
  if (relativePath.includes('.stories.')) return false
  return true
}

function collectSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry)
    const stat = statSync(fullPath)
    if (stat.isDirectory()) {
      if (entry === 'node_modules' || entry === 'dist' || entry === '.git') continue
      collectSourceFiles(fullPath, acc)
      continue
    }
    if (/\.(tsx|ts)$/.test(entry)) acc.push(fullPath)
  }
  return acc
}

function findCallSitesUnderRoot(repoRoot: string, scanRoot: string, callee: string): string[] {
  const needle = `${callee}(`
  const matches: string[] = []

  for (const file of collectSourceFiles(scanRoot)) {
    const source = readFileSync(file, 'utf8')
    if (!source.includes(needle)) continue
    const relativePath = relative(repoRoot, file)
    if (!isProductionSource(relativePath)) continue
    matches.push(relativePath)
  }

  return [...new Set(matches)].sort()
}

const RESOLVE_FORM_DENSITY_SCAN_ROOTS = ['packages/ui/src', 'apps/dashboard/src'] as const

export function findProductionResolveFormDensityCallSites(repoRoot: string): string[] {
  const matches: string[] = []
  for (const scanRoot of RESOLVE_FORM_DENSITY_SCAN_ROOTS) {
    matches.push(
      ...findCallSitesUnderRoot(repoRoot, join(repoRoot, scanRoot), 'resolveFormDensity'),
    )
  }
  return [...new Set(matches)].sort()
}

export function findProductionResolveFormDensityCallSitesInUi(repoRoot: string): string[] {
  return findCallSitesUnderRoot(repoRoot, join(repoRoot, 'packages/ui/src'), 'resolveFormDensity')
}

export function findProductionResolveFormDensityCallSitesInDashboard(repoRoot: string): string[] {
  return findCallSitesUnderRoot(
    repoRoot,
    join(repoRoot, 'apps/dashboard/src'),
    'resolveFormDensity',
  )
}

export function findProductionResolveFieldControlSizeCallSites(repoRoot: string): string[] {
  return findCallSitesUnderRoot(
    repoRoot,
    join(repoRoot, 'packages/ui/src'),
    'resolveFieldControlSize',
  )
}

export function assertAllowlistedCallSites(
  callSites: readonly string[],
  allowlist: ReadonlySet<string>,
  callee: string,
): void {
  const unauthorized = callSites.filter((path) => !allowlist.has(path))
  if (unauthorized.length > 0) {
    throw new Error(
      `Unauthorized production \`${callee}\` call sites:\n${unauthorized.map((p) => `  - ${p}`).join('\n')}\nUpdate ${callee} allowlist only after confirming a boundary or pure-map owner.`,
    )
  }
  const unexpected = [...allowlist].filter(
    (path) => path !== RESOLVE_FORM_DENSITY_MAP_PATH && !callSites.includes(path),
  )
  if (unexpected.length > 0) {
    throw new Error(
      `Stale ${callee} allowlist entries (no call site found):\n${unexpected.map((p) => `  - ${p}`).join('\n')}`,
    )
  }
}
