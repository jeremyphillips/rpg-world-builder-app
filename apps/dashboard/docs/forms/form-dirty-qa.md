# Focused form dirty-state verification

## Browser save

Start the [common-origin dev stack](../../../docs/agent-browser.md) with a dev-agent account.
From `apps/dashboard`, run:

```sh
pnpm exec vitest run --config vitest.node.config.ts \
  src/features/content/lib/forms/__tests__/save-lifecycle/form-dirty-qa-monster-dirty-after-save.browser.test.ts
```

The case creates one homebrew monster and removes it after the run. It verifies two successful
writes, a clean footer after each write, and the final sizes and trait list after reload.
Use `FORM_VALIDATION_PROXY_ORIGIN` for an alternate local proxy.

## Fast checks

- `monster-load-leave.test.tsx` mounts the monster tabs and footer and checks untouched navigation.
- `monster-post-save-baseline.integration.test.tsx` exercises structured trait hydration after an acknowledged save.
- `monster-system-overlay-managed-media-serialize.integration.test.ts` checks the system overlay serialization path.
- `form-submit-producer-stamp.test.tsx` covers programmatic resets and user edits during persistence.
- `use-content-save-session.discard.test.tsx` covers discard, including the mounted Class editor.
- `form-session-baseline.test.tsx` covers edit and reset ordering in the shared form session.
