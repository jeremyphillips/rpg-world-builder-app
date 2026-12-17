/** Integration-test hook for overlay reset transaction timing (post–blocker-check). */
export type ContentOverlayResetTransactionTestHook = {
  afterBlockerCheck?: () => Promise<void>
}

let contentOverlayResetTransactionTestHook: ContentOverlayResetTransactionTestHook | null = null

export function setContentOverlayResetTransactionTestHook(
  hook: ContentOverlayResetTransactionTestHook | null,
): void {
  contentOverlayResetTransactionTestHook = hook
}

export async function runContentOverlayResetAfterBlockerCheckHook(): Promise<void> {
  await contentOverlayResetTransactionTestHook?.afterBlockerCheck?.()
}
