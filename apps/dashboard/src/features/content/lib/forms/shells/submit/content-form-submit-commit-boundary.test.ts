/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest'
import type { UseFormReturn } from 'react-hook-form'
import { z } from 'zod'
import { createEmptyFormValidationProducerSession, type FormItem } from '@rpg/ui/form'

import * as evaluateLib from '../../validation/normalize-content-form-issues.lib'
import { runContentFormCommitAttempt } from './content-form-submit-commit.lib'

const schema = z.object({
  movement: z
    .array(z.object({ mode: z.string(), feet: z.number() }))
    .transform((rows) => Object.fromEntries(rows.map((row) => [row.mode, row.feet] as const))),
})

const fields: FormItem[] = [
  {
    type: 'switch',
    name: 'hover',
    label: 'Hover',
    visibility: {
      dependsOn: ['movement'],
      visibleWhen: (watched) => Array.isArray(watched.movement),
    },
  },
]

describe('runContentFormCommitAttempt authoring snapshot', () => {
  it('form-evaluate reads getValues while prepare receives the parsed record', async () => {
    const authoringSnapshot = {
      movement: [
        { mode: 'walk', feet: 30 },
        { mode: 'fly', feet: 60 },
      ],
    }
    const resolverParsed = { movement: { walk: 30, fly: 60 } }
    const form = {
      getValues: () => authoringSnapshot,
    } as unknown as UseFormReturn<z.input<typeof schema>>

    const evaluateSpy = vi.spyOn(evaluateLib, 'evaluateContentFormSchema')
    const persist = vi.fn()

    await runContentFormCommitAttempt({
      values: resolverParsed as never,
      form,
      publishSchema: schema,
      resolverFields: fields,
      producerSlot: 'draft-action',
      commitValidationIntent: 'draft',
      attempt: { stamp: 1, attemptId: 1 },
      readCurrent: () => ({ stamp: 1, attemptId: 1 }),
      producerSession: createEmptyFormValidationProducerSession(),
      ui: null,
      persist,
    })

    expect(evaluateSpy).toHaveBeenCalledWith(schema, authoringSnapshot, fields)
    expect(persist).toHaveBeenCalledWith({ movement: { walk: 30, fly: 60 } }, form)

    evaluateSpy.mockRestore()
  })

  it('returns success when stamp drifts after persist without superseding the attempt', async () => {
    let stampAfterPersist = false
    const persist = vi.fn(async () => {
      stampAfterPersist = true
    })
    const result = await runContentFormCommitAttempt({
      values: { movement: { walk: 30 } },
      form: {
        getValues: () => ({ movement: [{ mode: 'walk', feet: 30 }] }),
      } as never,
      publishSchema: schema,
      resolverFields: fields,
      producerSlot: 'draft-action',
      commitValidationIntent: 'draft',
      attempt: { stamp: 0, attemptId: 1 },
      readCurrent: () => ({ stamp: stampAfterPersist ? 1 : 0, attemptId: 1 }),
      persistSupersededRef: { current: false },
      producerSession: createEmptyFormValidationProducerSession(),
      ui: null,
      persist,
    })

    expect(result.kind).toBe('success')
    expect(persist).toHaveBeenCalledOnce()
  })
})
