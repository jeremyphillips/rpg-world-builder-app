/**
 * @vitest-environment jsdom
 */
import { useEffect, useRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { useUnsavedChangesConfirm } from './use-unsaved-changes-confirm'

function KeepEditingHarness({ onCancel }: { onCancel: () => void }) {
  const guard = useUnsavedChangesConfirm({ isDirty: true })
  const requestedRef = useRef(false)

  useEffect(() => {
    if (requestedRef.current) return
    requestedRef.current = true
    guard.request(() => undefined, onCancel)
  }, [guard, onCancel])

  return guard.dialog
}

describe('useUnsavedChangesConfirm keep editing callbacks', () => {
  it('invokes a shared cancel/reset callback once per keep editing action', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()

    render(<KeepEditingHarness onCancel={onCancel} />)

    await user.click(await screen.findByRole('button', { name: 'Keep editing' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
