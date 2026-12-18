/**
 * Shared dev-proxy harness for content form browser validation tests.
 * Requires `pnpm dev` on the proxy origin and root `.env.local` (`DEV_AGENT_*`).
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

export async function probeFormValidationProxy(
  origin = FORM_VALIDATION_PROXY_ORIGIN,
): Promise<boolean> {
  try {
    const res = await fetch(`${origin}/login`, { method: 'GET' })
    return res.ok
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
