/**
 * Shared dev-proxy harness for content form browser validation tests.
 * Requires `pnpm dev` (or an isolated slot) on the proxy origin with
 * `/api/health` and `/app/` ready, plus root `.env.local` (`DEV_AGENT_*`).
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { launchHeadlessChromium } from '@rpg/ui/test-utils'
import type { APIRequestContext, Browser, Page } from 'playwright'

export const FORM_VALIDATION_PROXY_ORIGIN =
  process.env.FORM_VALIDATION_PROXY_ORIGIN ?? 'http://127.0.0.1:8080'

export const FORM_DIRTY_QA_SYSTEM_RECORD_IDS = {
  monster: 'srd-cc-5.2.1:swarm-of-insects',
  class: 'srd-cc-5.2.1:fighter',
  spell: 'srd-cc-5.2.1:sacred-flame',
} as const

export type DevAgentCreds = { email: string; password: string }

export function resolveDevAgentEnvPath(): string {
  if (process.env.DEV_AGENT_ENV_FILE) {
    return process.env.DEV_AGENT_ENV_FILE
  }
  return join(process.cwd(), '../..', '.env.local')
}

export function loadDevAgentCreds(): DevAgentCreds | null {
  const envPath = resolveDevAgentEnvPath()
  if (!existsSync(envPath)) return null
  const text = readFileSync(envPath, 'utf8')
  const email = text.match(/^DEV_AGENT_EMAIL=(.+)$/m)?.[1]?.trim()
  const password = text.match(/^DEV_AGENT_PASSWORD=(.+)$/m)?.[1]?.trim()
  if (!email || !password) return null
  return { email, password }
}

/** Short readiness window — full browser walks use separate long timeouts. */
export const FORM_VALIDATION_PROXY_PROBE_TIMEOUT_MS = 5_000

const FORM_VALIDATION_PROXY_READINESS_PATHS = ['/api/health', '/app/'] as const

async function fetchReadinessPath(
  url: string,
  timeoutMs: number,
): Promise<{ ok: boolean; status: number }> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal, redirect: 'follow' })
    const status = res.status
    return { ok: status >= 200 && status < 400, status }
  } finally {
    clearTimeout(timer)
  }
}

export async function probeFormValidationProxy(
  origin = FORM_VALIDATION_PROXY_ORIGIN,
  options?: { timeoutMs?: number },
): Promise<boolean> {
  const timeoutMs = options?.timeoutMs ?? FORM_VALIDATION_PROXY_PROBE_TIMEOUT_MS
  try {
    for (const path of FORM_VALIDATION_PROXY_READINESS_PATHS) {
      const { ok } = await fetchReadinessPath(`${origin}${path}`, timeoutMs)
      if (!ok) return false
    }
    return true
  } catch {
    return false
  }
}

export type FormValidationProxyHarness = {
  creds: DevAgentCreds
  page: Page
  browser: Browser
  origin: string
}

export async function resolveFormValidationProxyHarness(options?: {
  origin?: string
  viewport?: { width: number; height: number }
}): Promise<{
  creds: DevAgentCreds | null
  page: Page | null
  browser: Browser | null
  origin: string
}> {
  const origin = options?.origin ?? FORM_VALIDATION_PROXY_ORIGIN
  const creds = loadDevAgentCreds()
  if (!creds) {
    return { creds: null, page: null, browser: null, origin }
  }
  const proxyUp = await probeFormValidationProxy(origin)
  if (!proxyUp) {
    return { creds, page: null, browser: null, origin }
  }
  try {
    const browser = await launchHeadlessChromium()
    const page = await browser.newPage({ viewport: options?.viewport })
    return { creds, page, browser, origin }
  } catch {
    return { creds, page: null, browser: null, origin }
  }
}

export async function seedFormValidationProxySession(input: {
  request: APIRequestContext
  origin: string
  creds: DevAgentCreds
}): Promise<void> {
  const csrfResponse = await input.request.get(`${input.origin}/api/auth/csrf`)
  if (!csrfResponse.ok()) {
    throw new Error(`CSRF bootstrap failed (${csrfResponse.status()})`)
  }
  const csrfBody = (await csrfResponse.json()) as { csrfToken?: string }
  const csrfToken = csrfBody.csrfToken
  if (!csrfToken) {
    throw new Error('CSRF bootstrap returned no token')
  }

  const loginResponse = await input.request.post(`${input.origin}/api/auth/login`, {
    headers: {
      'content-type': 'application/json',
      'x-csrf-token': csrfToken,
    },
    data: { email: input.creds.email, password: input.creds.password },
  })
  if (!loginResponse.ok()) {
    throw new Error(`Agent login failed (${loginResponse.status()})`)
  }
}

export async function resolveAgentLastSelectedCampaignId(input: {
  request: APIRequestContext
  origin: string
}): Promise<string> {
  const meResponse = await input.request.get(`${input.origin}/api/auth/me`)
  if (!meResponse.ok()) {
    throw new Error(`GET /api/auth/me failed (${meResponse.status()})`)
  }
  const meBody = (await meResponse.json()) as {
    user?: { lastSelectedCampaignId?: string }
  }
  const campaignId = meBody.user?.lastSelectedCampaignId
  if (!campaignId) {
    throw new Error(
      'Agent user needs lastSelectedCampaignId — select a campaign in the dashboard once.',
    )
  }
  return campaignId
}

export function buildCampaignContentAppUrl(
  origin: string,
  campaignId: string,
  pathSuffix: string,
): string {
  return `${origin}/app/campaigns/${campaignId}/${pathSuffix}`
}

export async function fetchProxyCsrfToken(input: {
  request: APIRequestContext
  origin: string
}): Promise<string> {
  const csrfResponse = await input.request.get(`${input.origin}/api/auth/csrf`)
  if (!csrfResponse.ok()) {
    throw new Error(`CSRF fetch failed (${csrfResponse.status()})`)
  }
  const csrfBody = (await csrfResponse.json()) as { csrfToken?: string }
  if (!csrfBody.csrfToken) {
    throw new Error('CSRF fetch returned no token')
  }
  return csrfBody.csrfToken
}
