/**
 * @vitest-environment jsdom
 */
import { z } from 'zod'
import { renderHook, act } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'
import { collectTabbedFormResolverItems, type FormItem, type TabbedFormTab } from '@rpg/ui/form'

import { makeCampaign } from '@/test/fixtures/campaigns'
import {
  flavorFields,
  settingsIdentityFields,
} from '@/features/campaign/lib/settings/campaign-profile-form-fields'
import { buildWorldSettingsFields } from '@/features/campaign/lib/settings/world-settings-form-fields'
import {
  campaignSettingsSchema,
  mapCampaignToSettingsValues,
  type CampaignSettingsValues,
} from '@/features/campaign/lib/settings/campaign-settings-form-values'

import { useRunnerFormSubmit } from './runner-form-submit.lib'

const fields: FormItem[] = [{ type: 'text', name: 'name', label: 'Name' }]
const schema = z.object({ name: z.string().min(1, 'Name is required.') })

describe('useRunnerFormSubmit', () => {
  it('does not call persist when schema evaluation fails', async () => {
    const persist = vi.fn()
    const { result } = renderHook(() =>
      useRunnerFormSubmit<{ name: string }>({
        schema,
        resolverFields: fields,
        fallbackMessage: 'Could not save.',
        persist,
        mountProducerChrome: false,
      }),
    )

    const form = renderHook(() => useForm<{ name: string }>({ defaultValues: { name: '' } })).result
      .current

    await act(async () => {
      await expect(result.current.onSubmit({ name: '' }, form)).rejects.toThrow()
    })

    expect(persist).not.toHaveBeenCalled()
    expect(form.getFieldState('name').error?.message).toBe('Name is required.')
  })

  it('calls persist for valid campaign settings values', async () => {
    const persist = vi.fn()
    const campaign = makeCampaign({
      identity: { name: 'Sunless Citadel', description: 'A dungeon delve.' },
      configuration: { flavor: { playStyle: ['dungeon_crawl'], mood: ['heroic'] } },
    })
    const tabs: TabbedFormTab[] = [
      { id: 'identity', label: 'Identity', fields: settingsIdentityFields },
      { id: 'flavor', label: 'Flavor', fields: flavorFields },
      { id: 'world', label: 'World', fields: buildWorldSettingsFields([]) },
    ]
    const resolverFields = collectTabbedFormResolverItems(tabs)
    const defaults = mapCampaignToSettingsValues(campaign)

    const { result } = renderHook(() =>
      useRunnerFormSubmit<CampaignSettingsValues>({
        schema: campaignSettingsSchema,
        resolverFields,
        formId: 'campaign-settings-test',
        fallbackMessage: 'Could not save.',
        persist,
        mountProducerChrome: false,
      }),
    )

    const form = renderHook(() => useForm<CampaignSettingsValues>({ defaultValues: defaults }))
      .result.current

    await act(async () => {
      await result.current.onSubmit(defaults, form)
    })

    expect(persist).toHaveBeenCalledTimes(1)
  })
})
