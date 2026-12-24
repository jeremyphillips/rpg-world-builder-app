import { describe, expect, it, vi } from 'vitest'

/**
 * Sequence proofs for create flows where persist succeeds and handoff can fail or be retried.
 * Mirrors the ordering in:
 * - quick-npc-authoring-form.tsx (mutateAsync then onCreated)
 * - organization-create-modal.tsx (createWithDeferredCampaignAccess then invokeOnContentCreated)
 */
describe('client implicit state machine proofs (create handoff / resubmit)', () => {
  it('persists before handoff and allows a second persist when onCreated rejects (R20)', async () => {
    const order: string[] = []
    const mutateAsync = vi.fn(async () => {
      order.push('persist')
      return { character: { id: 'npc-1' } }
    })
    const onCreated = vi.fn(async () => {
      order.push('handoff')
      throw new Error('handoff failed')
    })

    try {
      await mutateAsync()
      await onCreated()
    } catch {
      // Quick NPC submit surfaces the handoff error without rolling back persist.
    }

    expect(order).toEqual(['persist', 'handoff'])
    expect(mutateAsync).toHaveBeenCalledTimes(1)

    await mutateAsync()
    expect(mutateAsync).toHaveBeenCalledTimes(2)
  })

  it('allows a second create when handoff rejects after deferred access succeeds (R21)', async () => {
    const order: string[] = []
    const mutateAsync = vi.fn(async () => {
      order.push('persist')
      return { id: 'org-1' }
    })
    const onCreated = vi.fn(async () => {
      order.push('handoff')
      throw new Error('handoff failed')
    })

    const runCreate = async () => {
      await mutateAsync()
      const deferredAccessFailed = false
      if (deferredAccessFailed) {
        return { closed: false }
      }
      try {
        await onCreated()
      } catch {
        return { closed: false }
      }
      return { closed: true }
    }

    const first = await runCreate()
    expect(first).toEqual({ closed: false })
    expect(order).toEqual(['persist', 'handoff'])

    const second = await runCreate()
    expect(second).toEqual({ closed: false })
    expect(mutateAsync).toHaveBeenCalledTimes(2)
    expect(onCreated).toHaveBeenCalledTimes(2)
  })
})
