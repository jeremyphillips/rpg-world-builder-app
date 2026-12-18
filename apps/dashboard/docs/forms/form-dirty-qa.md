# Focused form dirty-state verification

## Browser save

Start the [common-origin dev stack](../../../docs/agent-browser.md) with a dev-agent account.
From `apps/dashboard`, run:

```sh
pnpm exec vitest run --config vitest.node.config.ts \
  src/features/content/lib/forms/__tests__/save-lifecycle/form-dirty-qa-monster-dirty-after-save.browser.test.ts
```

The file covers a homebrew monster and a system overlay. The homebrew case creates a monster
and removes it after the run. The overlay case reuses a dedicated dev campaign named
`QA system monster overlay save` and restores the starting Sizes. It checks the overlay PATCH
body and requires the second request to use the revision returned by the first response.
Both cases require a clean footer after each write and check the final values after reload.

Append `-t 'saves two system monster overlay edits'` to run only the overlay case.
Use `FORM_VALIDATION_PROXY_ORIGIN` for an alternate local proxy.

## Fast checks

- `monster-load-leave.test.tsx` mounts the monster tabs and footer and checks untouched navigation.
- `monster-post-save-baseline.integration.test.tsx` exercises structured trait hydration after an acknowledged save.
- `monster-system-overlay-managed-media-serialize.integration.test.ts` checks the system overlay serialization path.
- `form-submit-producer-stamp.test.tsx` covers programmatic resets and user edits during persistence.
- `use-content-save-session.discard.test.tsx` covers discard, including the mounted Class editor.
- `form-session-baseline.test.tsx` covers edit and reset ordering in the shared form session.
