import { fileURLToPath } from 'node:url'

import { createStorybookMainConfig } from '@rpg/config/storybook/main-base'

const workspaceOptimizeDepsExclude = [
  '@rpg/contracts',
  '@rpg/contracts/primitives',
  '@rpg/ui',
  '@rpg/ui/form',
  '@rpg/catalog',
  '@rpg/api-client',
  '@rpg/search',
  '@rpg/campaign-invite',
  '@rpg/character-narrative-integrations',
  '@rpg/name-generator-core',
  '@rpg/name-generator-data',
  '@rpg/name-generator-integrations',
] as const

export default createStorybookMainConfig({
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  viteFinal: async (viteConfig) => {
    viteConfig.resolve ??= {}
    viteConfig.resolve.alias = {
      ...viteConfig.resolve.alias,
      '@': fileURLToPath(new URL('../src', import.meta.url)),
    }
    viteConfig.optimizeDeps ??= {}
    viteConfig.optimizeDeps.holdUntilCrawlEnd = false
    viteConfig.optimizeDeps.exclude = [
      ...(viteConfig.optimizeDeps.exclude ?? []),
      ...workspaceOptimizeDepsExclude,
    ]
    viteConfig.optimizeDeps.include = [
      ...(viteConfig.optimizeDeps.include ?? []),
      'react',
      'react-dom',
      'react/jsx-dev-runtime',
      'react-router-dom',
      'react-hook-form',
      '@tanstack/react-query',
    ]
    return viteConfig
  },
})
