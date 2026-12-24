#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..')

const ROOT_FILES = [
  'AGENTS.md',
  'docs/architecture.md',
  'docs/architecture-ssot.md',
  'docs/agent-validation.md',
  'docs/agent-browser.md',
  'docs/content-types.md',
  'docs/directory-organization.md',
  'docs/complexity-remediation.md',
  'packages/contracts/docs/vocab-ssot.md',
  'packages/contracts/docs/structure.md',
  'packages/ui/docs/forms.md',
  'packages/ui/docs/semantic-style-layers.md',
  'packages/ui/docs/design-tokens.md',
  'packages/ui/docs/typography.md',
  'packages/ui/docs/breakpoints.md',
  'apps/dashboard/docs/entity-surfaces.md',
  'apps/dashboard/docs/card-guide.md',
]

function walk(dir, files = []) {
  if (!existsSync(dir)) return files
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) {
      walk(path, files)
      continue
    }
    if (/\.(md|mdc)$/.test(entry)) files.push(path)
  }
  return files
}

function headingSlug(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\w\- ]+/g, '')
    .replace(/ /g, '-')
}

function anchorsFor(file) {
  const text = readFileSync(file, 'utf8')
  const anchors = new Set()
  for (const line of text.split('\n')) {
    const match = /^(#{1,6})\s+(.*)$/.exec(line)
    if (match) anchors.add(headingSlug(match[2] ?? ''))
  }
  return anchors
}

export function collectAgentDocLinkFailures(root = repoRoot) {
  const files = [
    ...ROOT_FILES.map((file) => join(root, file)),
    ...walk(join(root, '.cursor/rules')),
    ...walk(join(root, '.cursor/skills')),
    ...walk(join(root, '.cursor/agents')),
  ]
  const failures = []

  for (const file of files) {
    if (!existsSync(file)) {
      failures.push(`missing scanned file ${file}`)
      continue
    }
    const text = readFileSync(file, 'utf8')
    const linkRegex = /\[[^\]]*]\(([^)]+)\)/g
    for (const match of text.matchAll(linkRegex)) {
      const raw = match[1] ?? ''
      if (!raw || raw.startsWith('http') || raw.startsWith('mailto:') || raw.startsWith('path/to/'))
        continue
      const [target, anchor] = raw.split('#')
      const resolved = target ? resolve(dirname(file), target) : file
      if (target && !existsSync(resolved)) {
        failures.push(`${relativeTo(root, file)} -> missing ${raw}`)
        continue
      }
      if (anchor && existsSync(resolved) && statSync(resolved).isFile()) {
        const anchors = anchorsFor(resolved)
        if (!anchors.has(anchor)) {
          failures.push(`${relativeTo(root, file)} -> missing anchor ${raw}`)
        }
      }
    }
  }

  return failures
}

function relativeTo(root, file) {
  return normalize(file).replace(`${normalize(root)}/`, '')
}

const invokedDirectly =
  process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])
if (invokedDirectly) {
  const failures = collectAgentDocLinkFailures()
  if (failures.length > 0) {
    console.error(failures.join('\n'))
    process.exit(1)
  }
  console.log('Agent doc links are intact.')
}
