/** Integration-test hook for overlay reset transaction timing (post–blocker-check). */
export type ContentOverlayResetTransactionTestHook = {
  afterBlockerCheck?: () => Promise<void>
}

let contentOverlayResetTransactionTestHook: ContentOverlayResetTransactionTestHook | null = null
let contentOverlayResetPostCommitScanHook: (() => Promise<void>) | null = null

export function setContentOverlayResetTransactionTestHook(
  hook: ContentOverlayResetTransactionTestHook | null,
): void {
  contentOverlayResetTransactionTestHook = hook
}

export async function runContentOverlayResetAfterBlockerCheckHook(): Promise<void> {
  await contentOverlayResetTransactionTestHook?.afterBlockerCheck?.()
}

export function setContentOverlayResetPostCommitScanHook(hook: (() => Promise<void>) | null): void {
  contentOverlayResetPostCommitScanHook = hook
}

export async function runContentOverlayResetPostCommitScanHook(): Promise<void> {
  await contentOverlayResetPostCommitScanHook?.()
}
