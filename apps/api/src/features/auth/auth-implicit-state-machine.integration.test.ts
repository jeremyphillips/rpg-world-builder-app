import { describe, expect, it } from 'vitest'

import { CSRF_HEADER, SESSION_COOKIE } from '../../lib/cookies'
import { verifySessionToken } from '../../lib/jwt'
import { defaultTestCredentials, newAuthAgent, registerTestUser } from '../../test/auth-agent'
import { useIntegrationApp } from '../../test/setup/integration-app'

const getApp = useIntegrationApp()

const credentials = {
  ...defaultTestCredentials,
  email: 'ism-r10-r11@example.com',
  displayName: 'ISM Proof User',
}

function sessionTokenFromSetCookie(setCookie: string[] | undefined): string {
  const header = setCookie?.find((value) => value.startsWith(`${SESSION_COOKIE}=`))
  if (!header) {
    throw new Error('Session cookie missing from Set-Cookie headers.')
  }
  const match = header.match(/^rpg_session=([^;]+)/)
  if (!match?.[1]) {
    throw new Error('Session token missing from session cookie header.')
  }
  return match[1]
}

describe('auth implicit state machine proofs (R10–R11)', () => {
  describe('R10 — CSRF rotation concurrent mutations', () => {
    it('rejects a mutation that still sends a stale CSRF header after GET /api/auth/csrf rotated the cookie', async () => {
      const { agent } = await newAuthAgent(getApp())

      const firstCsrf = await agent.get('/api/auth/csrf').expect(200)
      const staleToken = firstCsrf.body.csrfToken as string
      expect(staleToken).toBeTruthy()

      const rotated = await agent.get('/api/auth/csrf').expect(200)
      const currentToken = rotated.body.csrfToken as string
      expect(currentToken).not.toBe(staleToken)

      const res = await agent
        .post('/api/auth/register')
        .set(CSRF_HEADER, staleToken)
        .send({
          ...credentials,
          email: 'r10-stale-csrf@example.com',
        })
        .expect(403)

      expect(res.body.error.code).toBe('forbidden')
    })

    it('issues a new CSRF token on every GET /api/auth/csrf so overlapping client-held tokens can drift', async () => {
      const { agent } = await newAuthAgent(getApp())

      const first = (await agent.get('/api/auth/csrf').expect(200)).body.csrfToken as string
      const second = (await agent.get('/api/auth/csrf').expect(200)).body.csrfToken as string

      expect(first).toBeTruthy()
      expect(second).toBeTruthy()
      expect(second).not.toBe(first)
    })
  })

  describe('R11 — JWT valid after logout', () => {
    it('clears the session cookie on logout while the JWT still verifies until expiry', async () => {
      const { agent, csrfToken } = await registerTestUser(getApp(), credentials)

      const loginRes = await agent
        .post('/api/auth/login')
        .set(CSRF_HEADER, csrfToken)
        .send({ email: credentials.email, password: credentials.password })
        .expect(200)

      const userId = loginRes.body.user.id as string
      const sessionToken = sessionTokenFromSetCookie(
        loginRes.headers['set-cookie'] as string[] | undefined,
      )
      const logoutToken = loginRes.body.csrfToken as string

      await agent.post('/api/auth/logout').set(CSRF_HEADER, logoutToken).expect(200)

      await agent.get('/api/auth/me').expect(401)

      expect(verifySessionToken(sessionToken)).toEqual({ sub: userId, role: 'user' })
    })
  })
})
