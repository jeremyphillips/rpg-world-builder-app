import { RuleTester } from 'eslint'
import tseslint from 'typescript-eslint'
import { describe, it } from 'vitest'

import {
  noAbsoluteApiOrigin,
  noClientCookie,
  noClientSecretEnv,
  noComponentFetch,
} from './client-safety-guards.js'

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    ecmaVersion: 'latest',
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
})

tester.run('rpg-client/no-component-fetch', noComponentFetch, {
  valid: [
    { code: 'query.refetch()' },
    { code: 'void refetch()' },
    { code: 'const load = () => request("/api/thing")' },
  ],
  invalid: [
    {
      code: 'fetch("/api/thing")',
      errors: [{ messageId: 'banned' }],
    },
    {
      code: 'window.fetch("/api/thing")',
      errors: [{ messageId: 'banned' }],
    },
  ],
})

tester.run('rpg-client/no-client-cookie', noClientCookie, {
  valid: [{ code: 'const token = csrfToken' }],
  invalid: [{ code: 'document.cookie', errors: [{ messageId: 'banned' }] }],
})

tester.run('rpg-client/no-client-secret-env', noClientSecretEnv, {
  valid: [{ code: 'process.env.NODE_ENV' }],
  invalid: [{ code: 'process.env.SESSION_SECRET', errors: [{ messageId: 'banned' }] }],
})

tester.run('rpg-client/no-absolute-api-origin', noAbsoluteApiOrigin, {
  valid: [{ code: 'const url = "/api/thing"' }],
  invalid: [
    {
      code: 'const url = "http://127.0.0.1:5001/api/thing"',
      errors: [{ messageId: 'banned' }],
    },
  ],
})
