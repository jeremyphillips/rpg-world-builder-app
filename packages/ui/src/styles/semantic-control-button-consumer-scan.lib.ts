import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { stripTypeScriptComments } from './semantic-control-variants-geometry-ban.lib'
import { findBannedButtonConsumerClasses } from './semantic-control-button-consumer.lib'

const BUTTON_TAG_START_RE = /<(?:Button(?:Link)?|ActionButton)\b/g

function findJsxOpeningTagEnd(source: string, openBracketIndex: number): number {
  let i = openBracketIndex + 1
  let braceDepth = 0
  let inSingle = false
  let inDouble = false
  let inTemplate = false

  while (i < source.length) {
    const char = source[i]!
    const next = source[i + 1]

    if (inSingle) {
      if (char === '\\' && next != null) {
        i += 2
        continue
      }
      if (char === "'") inSingle = false
      i++
      continue
    }
    if (inDouble) {
      if (char === '\\' && next != null) {
        i += 2
        continue
      }
      if (char === '"') inDouble = false
      i++
      continue
    }
    if (inTemplate) {
      if (char === '\\' && next != null) {
        i += 2
        continue
      }
      if (char === '`') inTemplate = false
      i++
      continue
    }

    if (char === "'") {
      inSingle = true
      i++
      continue
    }
    if (char === '"') {
      inDouble = true
      i++
      continue
    }
    if (char === '`') {
      inTemplate = true
      i++
      continue
    }
    if (char === '{') {
      braceDepth++
      i++
      continue
    }
    if (char === '}') {
      braceDepth = Math.max(0, braceDepth - 1)
      i++
      continue
    }
    if (braceDepth === 0 && char === '/' && next === '>') {
      return i + 2
    }
    if (braceDepth === 0 && char === '>') {
      return i + 1
    }
    i++
  }

  return source.length
}

const CLASSNAME_LITERAL_ON_OPENING_RE =
  /\bclassName=(?:\{\s*)?['"`]([^'"`${]{0,500})['"`](?:\s*\})?/g

function literalsFromCnInner(inner: string): string[] {
  const literals: string[] = []
  for (const match of inner.matchAll(/['"`]([^'"`]+)['"`]/g)) {
    const literal = match[1]
    if (literal != null) literals.push(literal)
  }
  return literals
}

function mergeCnLiteralStrings(inner: string): string[] {
  if (inner.includes('?') && inner.includes(':')) {
    const segments: string[] = []
    const remainder = inner.replace(/\?[^:]*:[^,)]*/g, (ternary) => {
      const body = ternary.slice(1)
      const colon = body.indexOf(':')
      if (colon === -1) return ''
      segments.push(body.slice(0, colon), body.slice(colon + 1))
      return ''
    })
    segments.push(remainder)

    const merged: string[] = []
    for (const segment of segments) {
      const literals = literalsFromCnInner(segment)
      if (literals.length > 0) merged.push(literals.join(' '))
    }
    const allLiterals = literalsFromCnInner(inner)
    if (allLiterals.length > 0) merged.push(allLiterals.join(' '))
    return merged
  }

  const literals = literalsFromCnInner(inner)
  return literals.length > 0 ? [literals.join(' ')] : []
}

function extractClassStringsFromOpeningTag(openingTag: string): string[] {
  const out: string[] = []

  for (const match of openingTag.matchAll(CLASSNAME_LITERAL_ON_OPENING_RE)) {
    const literal = match[1]
    if (literal != null) out.push(literal)
  }

  const cnRe = /\bclassName=\{cn\s*\(\s*([^)]{0,800})\s*\)\s*\}/g
  for (const match of openingTag.matchAll(cnRe)) {
    const inner = match[1]
    if (inner == null) continue
    out.push(...mergeCnLiteralStrings(inner))
  }

  const exprRe = /\bclassName=\{([^}]{0,800})\}/g
  for (const match of openingTag.matchAll(exprRe)) {
    const inner = match[1]
    if (inner == null || inner.trim().startsWith('cn')) continue
    out.push(...literalsFromCnInner(inner))
    if (inner.includes('?') && inner.includes(':')) {
      out.push(...mergeCnLiteralStrings(inner))
    }
  }

  return out
}

export type ButtonConsumerClassViolation = {
  file: string
  classString: string
  banned: string[]
}

export function findButtonConsumerClassViolationsInSource(
  source: string,
  filePath: string,
): ButtonConsumerClassViolation[] {
  const stripped = stripTypeScriptComments(source)
  const hits: ButtonConsumerClassViolation[] = []

  for (const startMatch of stripped.matchAll(BUTTON_TAG_START_RE)) {
    const startIndex = startMatch.index
    if (startIndex == null) continue
    const endIndex = findJsxOpeningTagEnd(stripped, startIndex)
    const openingTag = stripped.slice(startIndex, endIndex)

    for (const classString of extractClassStringsFromOpeningTag(openingTag)) {
      const banned = findBannedButtonConsumerClasses(classString)
      if (banned.length > 0) {
        hits.push({ file: filePath, classString, banned })
      }
    }
  }

  return hits
}

function isProductionScanPath(absolutePath: string): boolean {
  if (absolutePath.includes('/__tests__/')) return false
  if (absolutePath.includes('/__stories__/')) return false
  if (/\.(?:test|spec)\.[cm]?[jt]sx?$/.test(absolutePath)) return false
  if (/\.stories\.[cm]?[jt]sx?$/.test(absolutePath)) return false
  if (absolutePath.endsWith('.d.ts')) return false
  return absolutePath.endsWith('.tsx') || absolutePath.endsWith('.jsx')
}

function collectProductionSources(root: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const absolutePath = join(root, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue
      collectProductionSources(absolutePath, acc)
      continue
    }
    if (isProductionScanPath(absolutePath)) acc.push(absolutePath)
  }
  return acc
}

export const BUTTON_CONSUMER_CLASS_SCAN_ROOTS = [
  'packages/ui/src',
  'apps/dashboard/src',
  'apps/public/src',
  'apps/bench/src',
  'packages/campaign-invite/src',
] as const

export function findButtonConsumerClassViolationsUnderRepo(
  repoRoot: string,
): ButtonConsumerClassViolation[] {
  const hits: ButtonConsumerClassViolation[] = []
  for (const relRoot of BUTTON_CONSUMER_CLASS_SCAN_ROOTS) {
    const absoluteRoot = join(repoRoot, relRoot)
    for (const file of collectProductionSources(absoluteRoot)) {
      const source = readFileSync(file, 'utf8')
      const relFile = relative(repoRoot, file)
      hits.push(...findButtonConsumerClassViolationsInSource(source, relFile))
    }
  }
  return hits
}
