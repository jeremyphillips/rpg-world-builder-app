/**
 * Client safety plugin for browser apps.
 * Uses dedicated rules so dashboard `no-restricted-syntax` matrices stay intact.
 */

export const CLIENT_FETCH_BAN_MESSAGE =
  'Use TanStack Query hooks for data access. Do not call fetch() in components or routes.'

export const CLIENT_ABSOLUTE_API_MESSAGE =
  'Use relative /api URLs behind the common origin. Do not hardcode API hosts.'

export const CLIENT_COOKIE_BAN_MESSAGE =
  'Do not read the session cookie in client code. The session cookie is host-only and httpOnly.'

export const CLIENT_SECRET_ENV_MESSAGE =
  'Do not read secrets through client bundles or use client modules.'

const SECRET_ENV = /SECRET|PASSWORD|PRIVATE_KEY|API_KEY/
const ABSOLUTE_API = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?\/api/

function isFetchCallee(node) {
  if (node.type === 'Identifier' && node.name === 'fetch') return true
  return (
    node.type === 'MemberExpression' &&
    !node.computed &&
    node.property.type === 'Identifier' &&
    node.property.name === 'fetch' &&
    node.object.type === 'Identifier' &&
    (node.object.name === 'window' || node.object.name === 'globalThis')
  )
}

export const noComponentFetch = {
  meta: {
    type: 'problem',
    docs: { description: 'Ban fetch() in feature components and routes' },
    schema: [],
    messages: { banned: CLIENT_FETCH_BAN_MESSAGE },
  },
  create(context) {
    return {
      CallExpression(node) {
        if (isFetchCallee(node.callee)) {
          context.report({ node, messageId: 'banned' })
        }
      },
    }
  },
}

export const noClientCookie = {
  meta: {
    type: 'problem',
    docs: { description: 'Ban document.cookie in client code' },
    schema: [],
    messages: { banned: CLIENT_COOKIE_BAN_MESSAGE },
  },
  create(context) {
    return {
      MemberExpression(node) {
        if (
          !node.computed &&
          node.object.type === 'Identifier' &&
          node.object.name === 'document' &&
          node.property.type === 'Identifier' &&
          node.property.name === 'cookie'
        ) {
          context.report({ node, messageId: 'banned' })
        }
      },
    }
  },
}

export const noClientSecretEnv = {
  meta: {
    type: 'problem',
    docs: { description: 'Ban secret env reads in client graphs' },
    schema: [],
    messages: { banned: CLIENT_SECRET_ENV_MESSAGE },
  },
  create(context) {
    return {
      MemberExpression(node) {
        if (
          !node.computed &&
          node.property.type === 'Identifier' &&
          SECRET_ENV.test(node.property.name) &&
          node.object.type === 'MemberExpression' &&
          !node.object.computed &&
          node.object.object.type === 'Identifier' &&
          node.object.object.name === 'process' &&
          node.object.property.type === 'Identifier' &&
          node.object.property.name === 'env'
        ) {
          context.report({ node, messageId: 'banned' })
        }
      },
    }
  },
}

export const noAbsoluteApiOrigin = {
  meta: {
    type: 'problem',
    docs: { description: 'Ban absolute local API origins' },
    schema: [],
    messages: { banned: CLIENT_ABSOLUTE_API_MESSAGE },
  },
  create(context) {
    return {
      Literal(node) {
        if (typeof node.value === 'string' && ABSOLUTE_API.test(node.value)) {
          context.report({ node, messageId: 'banned' })
        }
      },
      TemplateElement(node) {
        if (typeof node.value.raw === 'string' && ABSOLUTE_API.test(node.value.raw)) {
          context.report({ node, messageId: 'banned' })
        }
      },
    }
  },
}

export const rpgClientSafetyPlugin = {
  rules: {
    'no-component-fetch': noComponentFetch,
    'no-client-cookie': noClientCookie,
    'no-client-secret-env': noClientSecretEnv,
    'no-absolute-api-origin': noAbsoluteApiOrigin,
  },
}

const testAndStoryIgnores = [
  '**/*.{test,integration.test,stories}.{ts,tsx}',
  '**/__tests__/**',
  '**/__stories__/**',
]

export const clientSafetyGuards = [
  {
    files: [
      'src/features/**/components/**/*.{ts,tsx}',
      'src/features/**/routes/**/*.{ts,tsx}',
      'src/app/**/*.{ts,tsx}',
    ],
    ignores: testAndStoryIgnores,
    plugins: { 'rpg-client': rpgClientSafetyPlugin },
    rules: {
      'rpg-client/no-component-fetch': 'error',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: testAndStoryIgnores,
    plugins: { 'rpg-client': rpgClientSafetyPlugin },
    rules: {
      'rpg-client/no-client-cookie': 'error',
      'rpg-client/no-client-secret-env': 'error',
      'rpg-client/no-absolute-api-origin': 'error',
    },
  },
]
