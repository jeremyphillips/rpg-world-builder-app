import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { CONTENT_TYPE_KEYS, type ContentTypeKey } from '@rpg/contracts'

import { CONTENT_TYPE_INTEGRATION_MANIFEST } from './content-type-integration-manifest'
import { resolveRepoRoot } from './repo-root'

export type ContentTypeAuditFinding = {
  key: string
  missing: string[]
}

function isContentTypeKey(value: string): value is ContentTypeKey {
  return (CONTENT_TYPE_KEYS as readonly string[]).includes(value)
}

export function auditContentType(
  key: ContentTypeKey,
  repoRoot = resolveRepoRoot(),
): ContentTypeAuditFinding {
  const entry = CONTENT_TYPE_INTEGRATION_MANIFEST[key]
  const missing: string[] = []

  if (!entry) {
    return { key, missing: ['manifest entry'] }
  }

  if (entry.catalog.bundledContent === 'bundled') {
    const catalogPath = join(repoRoot, 'packages/catalog/src', key)
    if (!existsSync(catalogPath)) missing.push(`catalog package ${catalogPath}`)
  }

  if (entry.api?.registrationPath) {
    const apiPath = join(repoRoot, entry.api.registrationPath)
    if (!existsSync(apiPath)) missing.push(`API registration ${entry.api.registrationPath}`)
  } else {
    missing.push('API registration metadata')
  }

  if (entry.dashboard?.folder) {
    const dashboardPath = join(
      repoRoot,
      'apps/dashboard/src/features/content',
      entry.dashboard.folder,
    )
    if (!existsSync(dashboardPath)) missing.push(`dashboard folder ${entry.dashboard.folder}`)
  } else {
    missing.push('dashboard folder metadata')
  }

  if (entry.dashboard?.formDefinitionPath) {
    const formPath = join(repoRoot, entry.dashboard.formDefinitionPath)
    if (!existsSync(formPath)) missing.push(`form definition ${entry.dashboard.formDefinitionPath}`)
  }

  return { key, missing }
}

export function auditContentTypes(key?: string): ContentTypeAuditFinding[] {
  const keys = key ? [key] : [...CONTENT_TYPE_KEYS]
  return keys.map((candidate) => {
    if (!isContentTypeKey(candidate)) {
      return { key: candidate, missing: ['unknown ContentTypeKey'] }
    }
    return auditContentType(candidate)
  })
}

export function formatContentTypeAudit(findings: ContentTypeAuditFinding[]): string {
  return findings
    .map((finding) => {
      if (finding.missing.length === 0) return `${finding.key}: complete`
      return `${finding.key}: missing ${finding.missing.join('; ')}`
    })
    .join('\n')
}

const invokedDirectly = process.argv[1]?.includes('audit-cli')
if (invokedDirectly) {
  const key = process.argv[2]
  const findings = auditContentTypes(key)
  console.log(formatContentTypeAudit(findings))
  if (findings.some((finding) => finding.missing.length > 0)) {
    process.exitCode = 1
  }
}
